import { NextResponse } from "next/server";

// Clerk webhook handler stub
// TODO: Verify webhook signature with Clerk's svix library
// TODO: Handle user.created, user.updated, user.deleted events
export async function POST(req: Request) {
  const body = await req.json();
  const eventType = body.type as string;

  switch (eventType) {
    case "user.created": {
      // TODO: Create user record in database
      // const { id, email_addresses, first_name, last_name, image_url } = body.data;
      break;
    }
    case "user.updated": {
      // TODO: Update user record in database
      break;
    }
    case "user.deleted": {
      // TODO: Soft delete or remove user record
      break;
    }
  }

  return NextResponse.json({ received: true });
}
