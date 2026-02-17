//+------------------------------------------------------------------+
//|                                        Noktis_Sync_MT5.mq5   |
//|                                 Copyright 2025, Noktis        |
//|                                        https://noktis.ai     |
//+------------------------------------------------------------------+
#property copyright "Noktis"
#property link      "https://noktis.ai"
#property version   "1.00"
#property description "Automatically syncs closed trades to Noktis"

//--- Input parameters
input string ApiKey       = "";                              // Noktis API Key
input string ServerUrl    = "https://noktis.ai";         // Noktis Server URL
input int    SyncInterval = 15;                              // Sync interval (seconds)
input int    MaxHistory   = 100;                             // Max historical deals to check

//--- Global variables
ulong    g_syncedTickets[];  // Local dedup: already synced deal tickets
int      g_syncedCount = 0;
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
      Print("Noktis: Then RESTART MT5 completely.");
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

   // Cache account metadata for inclusion in every trade
   string broker = AccountInfoString(ACCOUNT_COMPANY);
   string currency = AccountInfoString(ACCOUNT_CURRENCY);
   StringReplace(broker, "\"", "\\\"");
   g_accountMeta = "\"accountNumber\":\"" + IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)) + "\","
                 + "\"platform\":\"mt5\","
                 + "\"accountBalance\":" + DoubleToString(AccountInfoDouble(ACCOUNT_BALANCE), 2) + ","
                 + "\"broker\":\"" + broker + "\","
                 + "\"accountCurrency\":\"" + currency + "\"";

   EventSetTimer(SyncInterval);

   Print("Noktis: EA initialized. Syncing every ", SyncInterval, " seconds.");
   Print("Noktis: Account: ", AccountInfoInteger(ACCOUNT_LOGIN), " | Broker: ", broker);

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
   string broker = AccountInfoString(ACCOUNT_COMPANY);
   string currency = AccountInfoString(ACCOUNT_CURRENCY);
   StringReplace(broker, "\"", "\\\"");
   g_accountMeta = "\"accountNumber\":\"" + IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)) + "\","
                 + "\"platform\":\"mt5\","
                 + "\"accountBalance\":" + DoubleToString(AccountInfoDouble(ACCOUNT_BALANCE), 2) + ","
                 + "\"broker\":\"" + broker + "\","
                 + "\"accountCurrency\":\"" + currency + "\"";

   SyncOpenPositions();
   SyncClosedDeals();
}

//+------------------------------------------------------------------+
//| Check if deal ticket is already synced                            |
//+------------------------------------------------------------------+
bool IsTicketSynced(ulong ticket)
{
   for(int i = 0; i < ArraySize(g_syncedTickets); i++)
   {
      if(g_syncedTickets[i] == ticket)
         return true;
   }
   return false;
}

//+------------------------------------------------------------------+
//| Add deal ticket to synced list                                    |
//+------------------------------------------------------------------+
void MarkTicketSynced(ulong ticket)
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
   return TimeToString(dt, TIME_DATE | TIME_SECONDS);
}

//+------------------------------------------------------------------+
//| Escape string for JSON                                            |
//+------------------------------------------------------------------+
string EscapeJson(string s)
{
   StringReplace(s, "\\", "\\\\");
   StringReplace(s, "\"", "\\\"");
   return s;
}

//+------------------------------------------------------------------+
//| Sync open positions to Noktis                                    |
//+------------------------------------------------------------------+
void SyncOpenPositions()
{
   int totalPositions = PositionsTotal();
   if(totalPositions == 0)
      return;

   string tradesJson = "";
   int count = 0;

   for(int i = 0; i < totalPositions && count < 50; i++)
   {
      ulong ticket = PositionGetTicket(i);
      if(ticket == 0) continue;

      ENUM_POSITION_TYPE posType = (ENUM_POSITION_TYPE)PositionGetInteger(POSITION_TYPE);
      string typeStr = (posType == POSITION_TYPE_BUY) ? "buy" : "sell";
      string symbol = PositionGetString(POSITION_SYMBOL);
      double lots = PositionGetDouble(POSITION_VOLUME);
      double openPrice = PositionGetDouble(POSITION_PRICE_OPEN);
      double currentPrice = PositionGetDouble(POSITION_PRICE_CURRENT);
      double profit = PositionGetDouble(POSITION_PROFIT);
      double swapVal = PositionGetDouble(POSITION_SWAP);
      datetime openTime = (datetime)PositionGetInteger(POSITION_TIME);
      double sl = PositionGetDouble(POSITION_SL);
      double tp = PositionGetDouble(POSITION_TP);
      long magic = (long)PositionGetInteger(POSITION_MAGIC);
      string comment = PositionGetString(POSITION_COMMENT);

      int digits = (int)SymbolInfoInteger(symbol, SYMBOL_DIGITS);

      string json = "{";
      json += "\"ticket\":" + IntegerToString((long)ticket) + ",";
      json += "\"symbol\":\"" + symbol + "\",";
      json += "\"type\":\"" + typeStr + "\",";
      json += "\"lots\":" + DoubleToString(lots, 4) + ",";
      json += "\"openPrice\":" + DoubleToString(openPrice, digits) + ",";
      json += "\"openTime\":\"" + FormatDateTime(openTime) + "\",";
      json += "\"profit\":" + DoubleToString(profit, 2) + ",";
      json += "\"commission\":0.00,";
      json += "\"swap\":" + DoubleToString(swapVal, 2) + ",";

      if(sl > 0)
         json += "\"stopLoss\":" + DoubleToString(sl, digits) + ",";
      if(tp > 0)
         json += "\"takeProfit\":" + DoubleToString(tp, digits) + ",";
      if(magic > 0)
         json += "\"magicNumber\":" + IntegerToString(magic) + ",";
      if(StringLen(comment) > 0)
         json += "\"comment\":\"" + EscapeJson(comment) + "\",";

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
      Print("Noktis: Synced ", count, " open position(s).");
   }
   else if(httpCode != -1)
   {
      string response = CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8);
      Print("Noktis: Open position sync returned HTTP ", httpCode, ": ", response);
   }
}

//+------------------------------------------------------------------+
//| Sync closed deals to Noktis                                    |
//+------------------------------------------------------------------+
void SyncClosedDeals()
{
   // Select all history
   if(!HistorySelect(0, TimeCurrent()))
   {
      Print("Noktis: Failed to select history.");
      return;
   }

   int totalDeals = HistoryDealsTotal();
   string tradesJson = "";
   int count = 0;
   int startFrom = MathMax(0, totalDeals - MaxHistory);

   // MT5 uses a deal-based model. We need to find DEAL_ENTRY_OUT deals
   // (trade exits) and reconstruct the full trade from the position.
   for(int i = startFrom; i < totalDeals && count < 50; i++)
   {
      ulong dealTicket = HistoryDealGetTicket(i);
      if(dealTicket == 0)
         continue;

      // Only process trade exits (closing deals)
      ENUM_DEAL_ENTRY entry = (ENUM_DEAL_ENTRY)HistoryDealGetInteger(dealTicket, DEAL_ENTRY);
      if(entry != DEAL_ENTRY_OUT)
         continue;

      ENUM_DEAL_TYPE dealType = (ENUM_DEAL_TYPE)HistoryDealGetInteger(dealTicket, DEAL_TYPE);
      if(dealType != DEAL_TYPE_BUY && dealType != DEAL_TYPE_SELL)
         continue;

      if(IsTicketSynced(dealTicket))
         continue;

      // For the exit deal: the trade direction is opposite to the closing deal type
      // Exit BUY means the position was SHORT, exit SELL means position was LONG
      string typeStr = (dealType == DEAL_TYPE_BUY) ? "sell" : "buy";

      string symbol = HistoryDealGetString(dealTicket, DEAL_SYMBOL);
      double lots = HistoryDealGetDouble(dealTicket, DEAL_VOLUME);
      double closePrice = HistoryDealGetDouble(dealTicket, DEAL_PRICE);
      double profit = HistoryDealGetDouble(dealTicket, DEAL_PROFIT);
      double commission = HistoryDealGetDouble(dealTicket, DEAL_COMMISSION);
      double swap = HistoryDealGetDouble(dealTicket, DEAL_SWAP);
      datetime closeTime = (datetime)HistoryDealGetInteger(dealTicket, DEAL_TIME);
      long positionId = (long)HistoryDealGetInteger(dealTicket, DEAL_POSITION_ID);
      long magic = (long)HistoryDealGetInteger(dealTicket, DEAL_MAGIC);
      string comment = HistoryDealGetString(dealTicket, DEAL_COMMENT);

      // Find the entry deal for this position to get open price and open time
      double openPrice = 0;
      datetime openTime = 0;
      double stopLoss = 0;
      double takeProfit = 0;

      for(int j = 0; j < totalDeals; j++)
      {
         ulong entryTicket = HistoryDealGetTicket(j);
         if(entryTicket == 0) continue;

         if((long)HistoryDealGetInteger(entryTicket, DEAL_POSITION_ID) == positionId &&
            (ENUM_DEAL_ENTRY)HistoryDealGetInteger(entryTicket, DEAL_ENTRY) == DEAL_ENTRY_IN)
         {
            openPrice = HistoryDealGetDouble(entryTicket, DEAL_PRICE);
            openTime = (datetime)HistoryDealGetInteger(entryTicket, DEAL_TIME);

            // Try to get SL/TP from the position if it still exists, otherwise skip
            if(PositionSelectByTicket(positionId))
            {
               stopLoss = PositionGetDouble(POSITION_SL);
               takeProfit = PositionGetDouble(POSITION_TP);
            }
            break;
         }
      }

      // If we couldn't find the entry, use close price as fallback
      if(openPrice == 0)
         openPrice = closePrice;
      if(openTime == 0)
         openTime = closeTime;

      int digits = (int)SymbolInfoInteger(symbol, SYMBOL_DIGITS);

      string json = "{";
      json += "\"ticket\":" + IntegerToString((long)dealTicket) + ",";
      json += "\"symbol\":\"" + symbol + "\",";
      json += "\"type\":\"" + typeStr + "\",";
      json += "\"lots\":" + DoubleToString(lots, 4) + ",";
      json += "\"openPrice\":" + DoubleToString(openPrice, digits) + ",";
      json += "\"closePrice\":" + DoubleToString(closePrice, digits) + ",";
      json += "\"openTime\":\"" + FormatDateTime(openTime) + "\",";
      json += "\"closeTime\":\"" + FormatDateTime(closeTime) + "\",";
      json += "\"profit\":" + DoubleToString(profit, 2) + ",";
      json += "\"commission\":" + DoubleToString(commission, 2) + ",";
      json += "\"swap\":" + DoubleToString(swap, 2) + ",";

      if(stopLoss > 0)
         json += "\"stopLoss\":" + DoubleToString(stopLoss, digits) + ",";

      if(takeProfit > 0)
         json += "\"takeProfit\":" + DoubleToString(takeProfit, digits) + ",";

      if(magic > 0)
         json += "\"magicNumber\":" + IntegerToString(magic) + ",";

      if(StringLen(comment) > 0)
         json += "\"comment\":\"" + EscapeJson(comment) + "\",";

      json += g_accountMeta;
      json += "}";

      if(count > 0)
         tradesJson += ",";

      tradesJson += json;
      count++;

      MarkTicketSynced(dealTicket);
   }

   if(count == 0)
   {
      static int s_noTradeLogCount = 0;
      s_noTradeLogCount++;
      // Log every 12th check (~1 min at 5s interval) to avoid spam
      if(s_noTradeLogCount % 12 == 1)
         Print("Noktis: No new closed trades to sync. Waiting...");
      return;
   }

   string payload = "{\"trades\":[" + tradesJson + "]}";

   // Send via WebRequest
   string headers = "Content-Type: application/json\r\nAuthorization: Bearer " + ApiKey;
   char   postData[];
   char   result[];
   string resultHeaders;

   StringToCharArray(payload, postData, 0, WHOLE_ARRAY, CP_UTF8);
   // Remove null terminator
   ArrayResize(postData, ArraySize(postData) - 1);

   int timeout = 10000;
   int httpCode = WebRequest("POST", g_endpoint, headers, timeout, postData, result, resultHeaders);

   if(httpCode == -1)
   {
      int err = GetLastError();
      Print("Noktis: WebRequest failed. Error ", err,
            ". Add \"", ServerUrl, "\" to Tools > Options > Expert Advisors > Allow WebRequest.");

      // Unmark tickets on failure so they retry
      int newSize = ArraySize(g_syncedTickets) - count;
      if(newSize < 0) newSize = 0;
      ArrayResize(g_syncedTickets, newSize);
      return;
   }

   string response = CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8);

   if(httpCode == 200)
   {
      g_syncedCount += count;
      Print("Noktis: Synced ", count, " trades successfully. Total synced: ", g_syncedCount);
   }
   else if(httpCode == 401)
   {
      Print("Noktis: Authentication failed (401). Check your API key.");
      // Unmark on auth failure
      int newSize = ArraySize(g_syncedTickets) - count;
      if(newSize < 0) newSize = 0;
      ArrayResize(g_syncedTickets, newSize);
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
