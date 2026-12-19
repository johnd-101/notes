import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const note = await prisma.note.update({
    where: { id },
    data: {
      ...(body.title !== undefined && { title: body.title?.trim() || null }),
      ...(body.content !== undefined && { content: String(body.content) }),
      ...(body.tags !== undefined && { tags: body.tags }),
      ...(body.color !== undefined && { color: body.color }),
      ...(body.pinned !== undefined && { pinned: Boolean(body.pinned) }),
    },
  });
  return NextResponse.json(note);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.note.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
