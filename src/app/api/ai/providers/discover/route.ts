import { NextResponse } from "next/server";
import { discoverLocalServers } from "@/lib/ai/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ============================================================
// POST /api/ai/providers/discover — scan the well-known local
// ports (Ollama 11434, LM Studio 1234, llama.cpp/MLX 8080,
// vLLM/TensorRT-LLM 8000, SGLang 30000, ExLlama 5000, Jan 1337,
// KoboldCpp 5001) and report every responding server with its
// model list. Read-only: nothing is saved.
// ============================================================

export async function POST() {
  try {
    const servers = await discoverLocalServers();
    return NextResponse.json({ ok: true, data: { servers } });
  } catch {
    return NextResponse.json({ ok: false, error: "DISCOVER_FAILED" }, { status: 500 });
  }
}
