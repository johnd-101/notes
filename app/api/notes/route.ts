import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const notes = await prisma.note.findMany({
    orderBy: [{ pinned: "desc" }, { updatedAt: "desc" }],
  });
  return NextResponse.json(notes);
}

export async function POST(req: Request) {
  const body = await req.json();
  const content = String(body.content ?? "").trim();
  if (!content) return NextResponse.json({ error: "Content is required" }, { status: 400 });

  const note = await prisma.note.create({
    data: {
      title: body.title?.trim() || null,
      content,
      tags: Array.isArray(body.tags) ? body.tags : [],
      color: body.color || "default",
      pinned: Boolean(body.pinned),
    },
  });
  return NextResponse.json(note, { status: 201 });
}
