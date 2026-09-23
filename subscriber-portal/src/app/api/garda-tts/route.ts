import { NextRequest, NextResponse } from "next/server";

const GARDA_TTS_URL = process.env.EDGE_TTS_URL || "https://iss-uitjbt.inovasiuitjbt.uk/edge-tts/v1/audio/speech";
const EDGE_TTS_API_KEY = process.env.EDGE_TTS_API_KEY || "garda_secret_123";

export async function POST(req: NextRequest) {
  try {
    const { text, voice, speed } = await req.json();

    if (!text) {
      return NextResponse.json({ error: "Teks tidak boleh kosong" }, { status: 400 });
    }

    let rawText = String(text);
    // 1. Hapus istilah akuntansi/metrik bahasa Inggris berulang dalam kurung (Occupied Room-Nights)
    rawText = rawText.replace(/\s*\(\s*(?:occupied|available|total)?\s*room[\s\-]nights?\s*\)/gi, "");

    // 2. Bersihkan blok LaTeX math $$ ... $$ menjadi kalimat verbal alami
    rawText = rawText.replace(/\$\$([\s\S]*?)\$\$/g, (_, content) => {
      const c = content
        .replace(/\\text\s*\{([^}]+)\}/g, "$1")
        .replace(/\\frac\s*\{([^}]+)\}\s*\{([^}]+)\}/g, "$1 per $2")
        .replace(/\\%/g, " persen")
        .replace(/%/g, " persen")
        .replace(/\\times/g, " kali ")
        .replace(/\\approx/g, " kira-kira ")
        .replace(/=/g, " sama dengan ")
        .replace(/\\[a-zA-Z]+/g, "")
        .replace(/[{}\\]/g, "")
        .trim();
      return c ? ` ${c}. ` : "";
    });

    // 3. Bersihkan inline LaTeX $ ... $
    rawText = rawText.replace(/\$([^\$\n]+)\$/g, (_, content) => {
      const c = content
        .replace(/\\text\s*\{([^}]+)\}/g, "$1")
        .replace(/\\frac\s*\{([^}]+)\}\s*\{([^}]+)\}/g, "$1 per $2")
        .replace(/\\%/g, " persen")
        .replace(/%/g, " persen")
        .replace(/\\times/g, " kali ")
        .replace(/\\approx/g, " kira-kira ")
        .replace(/=/g, " sama dengan ")
        .replace(/\\[a-zA-Z]+/g, "")
        .replace(/[{}\\]/g, "")
        .trim();
      return c ? ` ${c} ` : "";
    });

    // Format teks agar pembacaan daftar/list memiliki jeda yang jelas dan alami (tidak nyambung langsung)
    const lines = rawText.split(/\r?\n/);
    const speechBlocks: string[] = [];

    for (let line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      // Lewati divider garis horizontal markdown
      if (/^(\*{3,}|-{3,}|_{3,})$/.test(trimmed)) {
        continue;
      }

      // Header markdown (### ...)
      const headerMatch = trimmed.match(/^#+\s*(.+)$/);
      if (headerMatch) {
        let hText = headerMatch[1]
          .replace(/[\u{1F300}-\u{1FAD6}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}]/gu, "")
          .replace(/[\*\_~`]/g, "")
          .trim();
        if (hText) {
          if (!/[.!?:]$/.test(hText)) hText += ".";
          speechBlocks.push(hText + " ...");
        }
        continue;
      }

      // Poin daftar / list item (* ..., - ..., 1. ...)
      const listMatch = trimmed.match(/^[\*\-•]\s+(.+)$/) || trimmed.match(/^(\d+)\.\s+(.+)$/);
      if (listMatch) {
        let itemText = (listMatch[2] || listMatch[1])
          .replace(/[\u{1F300}-\u{1FAD6}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}]/gu, "")
          .replace(/\*\*(.*?)\*\*/g, "$1")
          .replace(/\*(.*?)\*/g, "$1")
          .replace(/`([^`]+)`/g, "$1")
          .replace(/\bvs\.?\b/gi, "versus")
          .trim();

        if (itemText) {
          if (!/[.!?:]$/.test(itemText)) itemText += ".";
          // Berikan jeda tiga titik (...) agar Edge TTS mengambil napas / jeda ~0.8 detik antar list
          speechBlocks.push(itemText + " ...");
        }
        continue;
      }

      // Paragraf / teks biasa
      let cleanLine = trimmed
        .replace(/[\u{1F300}-\u{1FAD6}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}]/gu, "")
        .replace(/\$\s*\\rightarrow\s*\$|\\rightarrow|\$\s*\\to\s*\$|→/gi, " ke ")
        .replace(/\$\s*\\Rightarrow\s*\$|\\Rightarrow|⇒/gi, " menuju ")
        .replace(/\$\s*\\times\s*\$|\\times|×/gi, " kali ")
        .replace(/\$([^\$\n]+)\$/g, "$1")
        .replace(/\*\*(.*?)\*\*/g, "$1")
        .replace(/\*(.*?)\*/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/[\_~#\\+]/g, " ")
        .replace(/\bvs\.?\b/gi, "versus")
        .trim();

      if (cleanLine) {
        if (!/[.!?:]$/.test(cleanLine)) cleanLine += ".";
        speechBlocks.push(cleanLine);
      }
    }

    const sanitizedText = speechBlocks.join(" ")
      .replace(/\s+/g, " ")
      .replace(/\.\.\.\s*\.\.\./g, "...")
      .trim();

    if (!sanitizedText) {
      return NextResponse.json({ error: "Teks kosong setelah sanitasi" }, { status: 400 });
    }

    // Dukung sintesis teks respons hingga 1500 karakter agar poin-poin tidak terpotong di tengah
    let speechInput = sanitizedText;
    if (speechInput.length > 1500) {
      const trimmed = speechInput.slice(0, 1500);
      const lastDot = Math.max(trimmed.lastIndexOf(". "), trimmed.lastIndexOf("? "), trimmed.lastIndexOf("! "));
      speechInput = lastDot > 500 ? trimmed.slice(0, lastDot + 1) : trimmed + "...";
    }

    const payload = {
      model: "tts-1",
      input: speechInput,
      voice: voice || "id-ID-ArdiNeural",
      response_format: "mp3",
      speed: Number(speed) || 1.05,
    };

    // Timeout 12 detik agar sintesis suara berdurasi sedang selesai dengan lancar
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch(GARDA_TTS_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "audio/mpeg, application/json",
          "Authorization": `Bearer ${EDGE_TTS_API_KEY}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.warn("Garda Edge TTS API returned non-ok:", response.status, errorText);
        return NextResponse.json({ error: `Edge TTS Error: ${response.statusText}`, fallback: true }, { status: 503 });
      }

      const audioBuffer = await response.arrayBuffer();

      return new NextResponse(audioBuffer, {
        headers: {
          "Content-Type": "audio/mpeg",
          "Content-Length": audioBuffer.byteLength.toString(),
        },
      });
    } catch (fetchErr: any) {
      clearTimeout(timeoutId);
      console.warn("Garda Edge TTS unreachable/timed out. Recommending browser TTS fallback:", fetchErr.message);
      return NextResponse.json({ error: "Edge TTS service timeout or unreachable", fallback: true }, { status: 503 });
    }
  } catch (err: any) {
    console.error("Garda TTS Route Handler Error:", err);
    return NextResponse.json({ error: "Sintesis suara tidak dapat diproses saat ini.", fallback: true }, { status: 500 });
  }
}
