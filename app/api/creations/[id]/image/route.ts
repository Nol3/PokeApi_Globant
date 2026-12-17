import { creationIdSchema } from "@/lib/validation";
import { getStore } from "@/lib/server/store";
import { errorResponse } from "@/lib/server/http";
import { downloadFileName, extensionForMime } from "@/lib/server/view";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const parsedId = creationIdSchema.safeParse(id);
  if (!parsedId.success) {
    return errorResponse("Identificador no válido.", 400, "invalid_id");
  }

  try {
    const store = getStore();
    const creation = await store.getCreation(parsedId.data);
    if (!creation) {
      return errorResponse("Esa ilustración no existe o ha caducado.", 404, "not_found");
    }
    const image = await store.getImage(parsedId.data);
    if (!image) {
      return errorResponse("La ilustración no está disponible.", 404, "not_found");
    }

    const wantsDownload = new URL(request.url).searchParams.get("download") === "1";
    const filename = downloadFileName(
      creation.name,
      creation.id,
      extensionForMime(image.mime),
    );
    const headers = new Headers({
      "Content-Type": image.mime,
      "Content-Length": String(image.data.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": `${wantsDownload ? "attachment" : "inline"}; filename="${filename}"`,
    });
    return new Response(new Uint8Array(image.data), { status: 200, headers });
  } catch (error) {
    console.error("[creations/:id/image] error", error);
    return errorResponse("No se pudo cargar la ilustración.", 500, "image_failed");
  }
}
