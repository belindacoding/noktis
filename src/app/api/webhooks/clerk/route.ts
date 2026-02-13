import { NextRequest, NextResponse } from "next/server";
import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { createUser, updateUser, getUserByClerkId } from "@/db/queries/users";

export async function POST(req: NextRequest) {
  let evt;
  try {
    evt = await verifyWebhook(req);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  switch (evt.type) {
    case "user.created": {
      const { id, email_addresses, first_name, last_name, image_url } =
        evt.data;
      const email = email_addresses?.[0]?.email_address;
      if (!email) break;

      const name = [first_name, last_name].filter(Boolean).join(" ") || null;

      await createUser({
        clerkId: id,
        email,
        name,
        avatarUrl: image_url ?? null,
      });
      break;
    }

    case "user.updated": {
      const { id, email_addresses, first_name, last_name, image_url } =
        evt.data;
      const user = await getUserByClerkId(id);
      if (!user) break;

      const email = email_addresses?.[0]?.email_address;
      const name = [first_name, last_name].filter(Boolean).join(" ") || null;

      await updateUser(user.id, {
        ...(email ? { email } : {}),
        name,
        avatarUrl: image_url ?? null,
      });
      break;
    }

    case "user.deleted": {
      const { id } = evt.data;
      if (id) {
        await db.delete(users).where(eq(users.clerkId, id));
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
