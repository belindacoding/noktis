//+------------------------------------------------------------------+
//|                                        Noktis_Sync_MT4.mq4   |
//|                                 Copyright 2025, Noktis        |
//|                                        https://noktis.ai     |
//+------------------------------------------------------------------+
#property copyright "Noktis"
#property link      "https://noktis.ai"
#property version   "1.00"
#property strict
#property description "Automatically syncs closed trades to Noktis"

//--- Input parameters
input string ApiKey       = "";                              // Noktis API Key
input string ServerUrl    = "https://noktis.ai";         // Noktis Server URL
input int    SyncInterval = 5;                               // Sync interval (seconds)
input int    MaxHistory   = 100;                             // Max historical orders to check

//--- Global variables
int      g_syncedTickets[];  // Local dedup: already synced ticket numbers
int      g_syncedCount = 0;
datetime g_lastSync    = 0;
string   g_endpoint;
string   g_accountMeta;  // Cached account metadata JSON fragment

//+------------------------------------------------------------------+
//| Expert initialization                                             |
//+------------------------------------------------------------------+
int OnInit()
{
   if(StringLen(ApiKey) == 0)
   {
      Print("Noktis: ERROR - API Key is required. Get one from Settings > EA Sync.");
      return(INIT_PARAMETERS_INCORRECT);
   }

   if(StringLen(ServerUrl) == 0)
   {
      Print("Noktis: ERROR - Server URL is required.");
      return(INIT_PARAMETERS_INCORRECT);
   }

   g_endpoint = ServerUrl + "/api/webhooks/ea";

   // Remove trailing slash if present
   if(StringSubstr(g_endpoint, StringLen(g_endpoint) - 1) == "/")
      g_endpoint = StringSubstr(g_endpoint, 0, StringLen(g_endpoint) - 1);

   // Test connectivity before starting
   Print("Noktis: Testing connection to ", g_endpoint, " ...");
   string testHeaders = "Authorization: Bearer " + ApiKey;
   char   testData[];
   char   testResult[];
   string testResultHeaders;

   int testCode = WebRequest("GET", g_endpoint, testHeaders, 10000, testData, testResult, testResultHeaders);

   if(testCode == -1)
   {
      int err = GetLastError();
      Print("Noktis: CONNECTION FAILED. Error ", err);
      Print("Noktis: Make sure \"", ServerUrl, "\" is in Tools > Options > Expert Advisors > Allow WebRequest.");
      Print("Noktis: Then RESTART MT4 completely.");
      return(INIT_FAILED);
   }
   else if(testCode == 401)
   {
      string resp = CharArrayToString(testResult, 0, WHOLE_ARRAY, CP_UTF8);
      Print("Noktis: CONNECTION OK but API key is invalid. Check your key in Settings > EA Sync.");
      Print("Noktis: Server response: ", resp);
      return(INIT_FAILED);
   }
   else if(testCode == 200)
   {
      Print("Noktis: CONNECTION OK. Connected to Noktis successfully!");
   }
   else
   {
      Print("Noktis: Unexpected response (HTTP ", testCode, "). Continuing anyway.");
   }

   // Cache account metadata
   string broker = AccountCompany();
   string currency = AccountCurrency();
   StringReplace(broker, "\"", "\\\"");
   g_accountMeta = "\"accountNumber\":\"" + IntegerToString(AccountNumber()) + "\","
                 + "\"platform\":\"mt4\","
                 + "\"accountBalance\":" + DoubleToStr(AccountBalance(), 2) + ","
                 + "\"broker\":\"" + broker + "\","
                 + "\"accountCurrency\":\"" + currency + "\"";

   EventSetTimer(SyncInterval);

   Print("Noktis: EA initialized. Syncing every ", SyncInterval, " seconds.");
   Print("Noktis: Account: ", AccountNumber(), " | Broker: ", broker);

   return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Expert deinitialization                                           |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
   EventKillTimer();
   Print("Noktis: EA stopped. Total synced: ", g_syncedCount);
}

//+------------------------------------------------------------------+
//| Timer event handler                                               |
//+------------------------------------------------------------------+
void OnTimer()
{
   // Refresh balance in metadata each tick
   string broker = AccountCompany();
   string currency = AccountCurrency();
   StringReplace(broker, "\"", "\\\"");
   g_accountMeta = "\"accountNumber\":\"" + IntegerToString(AccountNumber()) + "\","
                 + "\"platform\":\"mt4\","
                 + "\"accountBalance\":" + DoubleToStr(AccountBalance(), 2) + ","
                 + "\"broker\":\"" + broker + "\","
                 + "\"accountCurrency\":\"" + currency + "\"";

   SyncOpenOrders();
   SyncClosedOrders();
}

//+------------------------------------------------------------------+
//| Check if ticket is already synced                                 |
//+------------------------------------------------------------------+
bool IsTicketSynced(int ticket)
{
   for(int i = 0; i < ArraySize(g_syncedTickets); i++)
   {
      if(g_syncedTickets[i] == ticket)
         return true;
   }
   return false;
}

//+------------------------------------------------------------------+
//| Add ticket to synced list                                         |
//+------------------------------------------------------------------+
void MarkTicketSynced(int ticket)
{
   int size = ArraySize(g_syncedTickets);
   ArrayResize(g_syncedTickets, size + 1);
   g_syncedTickets[size] = ticket;
}

//+------------------------------------------------------------------+
//| Format datetime for JSON                                          |
//+------------------------------------------------------------------+
string FormatDateTime(datetime dt)
{
   return TimeToStr(dt, TIME_DATE | TIME_SECONDS);
}

//+------------------------------------------------------------------+
//| Build JSON for a single trade                                     |
//+------------------------------------------------------------------+
string TradeToJson(int ticket)
{
   if(!OrderSelect(ticket, SELECT_BY_TICKET))
      return "";

   int type = OrderType();
   // Only sync closed market orders (OP_BUY=0, OP_SELL=1)
   if(type != OP_BUY && type != OP_SELL)
      return "";

   string typeStr = (type == OP_BUY) ? "buy" : "sell";

   string json = "{";
   json += "\"ticket\":" + IntegerToString(OrderTicket()) + ",";
   json += "\"symbol\":\"" + OrderSymbol() + "\",";
   json += "\"type\":\"" + typeStr + "\",";
   json += "\"lots\":" + DoubleToStr(OrderLots(), 4) + ",";
   json += "\"openPrice\":" + DoubleToStr(OrderOpenPrice(), (int)MarketInfo(OrderSymbol(), MODE_DIGITS)) + ",";
   json += "\"closePrice\":" + DoubleToStr(OrderClosePrice(), (int)MarketInfo(OrderSymbol(), MODE_DIGITS)) + ",";
   json += "\"openTime\":\"" + FormatDateTime(OrderOpenTime()) + "\",";
   json += "\"closeTime\":\"" + FormatDateTime(OrderCloseTime()) + "\",";
   json += "\"profit\":" + DoubleToStr(OrderProfit(), 2) + ",";
   json += "\"commission\":" + DoubleToStr(OrderCommission(), 2) + ",";
   json += "\"swap\":" + DoubleToStr(OrderSwap(), 2) + ",";

   if(OrderStopLoss() > 0)
      json += "\"stopLoss\":" + DoubleToStr(OrderStopLoss(), (int)MarketInfo(OrderSymbol(), MODE_DIGITS)) + ",";

   if(OrderTakeProfit() > 0)
      json += "\"takeProfit\":" + DoubleToStr(OrderTakeProfit(), (int)MarketInfo(OrderSymbol(), MODE_DIGITS)) + ",";

   if(OrderMagicNumber() > 0)
      json += "\"magicNumber\":" + IntegerToString(OrderMagicNumber()) + ",";

   if(StringLen(OrderComment()) > 0)
      json += "\"comment\":\"" + OrderComment() + "\",";

   json += g_accountMeta;
   json += "}";

   return json;
}

//+------------------------------------------------------------------+
//| Sync open orders to Noktis                                      |
//+------------------------------------------------------------------+
void SyncOpenOrders()
{
   int totalOrders = OrdersTotal();
   if(totalOrders == 0)
      return;

   string tradesJson = "";
   int count = 0;

   for(int i = 0; i < totalOrders && count < 50; i++)
   {
      if(!OrderSelect(i, SELECT_BY_POS, MODE_TRADES))
         continue;

      int type = OrderType();
      if(type != OP_BUY && type != OP_SELL)
         continue;

      string typeStr = (type == OP_BUY) ? "buy" : "sell";
      int digits = (int)MarketInfo(OrderSymbol(), MODE_DIGITS);

      string json = "{";
      json += "\"ticket\":" + IntegerToString(OrderTicket()) + ",";
      json += "\"symbol\":\"" + OrderSymbol() + "\",";
      json += "\"type\":\"" + typeStr + "\",";
      json += "\"lots\":" + DoubleToStr(OrderLots(), 4) + ",";
      json += "\"openPrice\":" + DoubleToStr(OrderOpenPrice(), digits) + ",";
      json += "\"openTime\":\"" + FormatDateTime(OrderOpenTime()) + "\",";
      json += "\"profit\":" + DoubleToStr(OrderProfit(), 2) + ",";
      json += "\"commission\":" + DoubleToStr(OrderCommission(), 2) + ",";
      json += "\"swap\":" + DoubleToStr(OrderSwap(), 2) + ",";

      if(OrderStopLoss() > 0)
         json += "\"stopLoss\":" + DoubleToStr(OrderStopLoss(), digits) + ",";
      if(OrderTakeProfit() > 0)
         json += "\"takeProfit\":" + DoubleToStr(OrderTakeProfit(), digits) + ",";
      if(OrderMagicNumber() > 0)
         json += "\"magicNumber\":" + IntegerToString(OrderMagicNumber()) + ",";
      if(StringLen(OrderComment()) > 0)
         json += "\"comment\":\"" + OrderComment() + "\",";

      json += g_accountMeta + ",";
      json += "\"status\":\"open\"";
      json += "}";

      if(count > 0)
         tradesJson += ",";
      tradesJson += json;
      count++;
   }

   if(count == 0)
      return;

   string payload = "{\"trades\":[" + tradesJson + "]}";

   string headers = "Content-Type: application/json\r\nAuthorization: Bearer " + ApiKey;
   char   postData[];
   char   result[];
   string resultHeaders;

   StringToCharArray(payload, postData, 0, WHOLE_ARRAY, CP_UTF8);
   ArrayResize(postData, ArraySize(postData) - 1);

   int httpCode = WebRequest("POST", g_endpoint, headers, 10000, postData, result, resultHeaders);

   if(httpCode == 200)
   {
      Print("Noktis: Synced ", count, " open order(s).");
   }
   else if(httpCode != -1)
   {
      string response = CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8);
      Print("Noktis: Open order sync returned HTTP ", httpCode, ": ", response);
   }
}

//+------------------------------------------------------------------+
//| Sync closed orders to Noktis                                   |
//+------------------------------------------------------------------+
void SyncClosedOrders()
{
   int totalHistory = OrdersHistoryTotal();
   string tradesJson = "";
   int count = 0;
   int startFrom = MathMax(0, totalHistory - MaxHistory);

   for(int i = startFrom; i < totalHistory && count < 50; i++)
   {
      if(!OrderSelect(i, SELECT_BY_POS, MODE_HISTORY))
         continue;

      int ticket = OrderTicket();
      int type = OrderType();

      // Skip non-market orders and already synced
      if(type != OP_BUY && type != OP_SELL)
         continue;

      if(IsTicketSynced(ticket))
         continue;

      string tradeJson = TradeToJson(ticket);
      if(StringLen(tradeJson) == 0)
         continue;

      if(count > 0)
         tradesJson += ",";

      tradesJson += tradeJson;
      count++;
   }

   if(count == 0)
      return;

   string payload = "{\"trades\":[" + tradesJson + "]}";

   // Send via WebRequest
   string headers = "Content-Type: application/json\r\nAuthorization: Bearer " + ApiKey;
   char   postData[];
   char   result[];
   string resultHeaders;

   StringToCharArray(payload, postData, 0, WHOLE_ARRAY, CP_UTF8);
   // Remove null terminator that MQL4 adds
   ArrayResize(postData, ArraySize(postData) - 1);

   int timeout = 10000; // 10 seconds
   int httpCode = WebRequest("POST", g_endpoint, headers, timeout, postData, result, resultHeaders);

   if(httpCode == -1)
   {
      int err = GetLastError();
      Print("Noktis: WebRequest failed. Error ", err,
            ". Make sure to add \"", ServerUrl, "\" to Tools > Options > Expert Advisors > Allow WebRequest.");
      return;
   }

   string response = CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8);

   if(httpCode == 200)
   {
      // Mark all sent tickets as synced
      for(int i = startFrom; i < totalHistory; i++)
      {
         if(!OrderSelect(i, SELECT_BY_POS, MODE_HISTORY))
            continue;

         int ticket = OrderTicket();
         int type = OrderType();

         if(type != OP_BUY && type != OP_SELL)
            continue;

         if(!IsTicketSynced(ticket))
         {
            MarkTicketSynced(ticket);
            g_syncedCount++;
         }
      }

      Print("Noktis: Synced ", count, " trades successfully. Total synced: ", g_syncedCount);
   }
   else if(httpCode == 401)
   {
      Print("Noktis: Authentication failed (401). Check your API key.");
   }
   else if(httpCode == 429)
   {
      Print("Noktis: Rate limited (429). Will retry next interval.");
   }
   else
   {
      Print("Noktis: Server returned HTTP ", httpCode, ". Response: ", response);
   }
}

//+------------------------------------------------------------------+
//| Tick event (required but not used)                                |
//+------------------------------------------------------------------+
void OnTick()
{
   // Sync is timer-based, not tick-based
}
//+------------------------------------------------------------------+
