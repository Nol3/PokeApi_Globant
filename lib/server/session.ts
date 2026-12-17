import { getServerSession } from "next-auth";
import { authOptions } from "./auth";

export interface Viewer {
  id: string;
  name?: string | null;
}

/** Devuelve el usuario autenticado o null sin lanzar si no hay sesión. */
export async function getViewer(): Promise<Viewer | null> {
  try {
    const session = await getServerSession(authOptions);
    const id = session?.user?.id;
    if (!id) return null;
    return { id, name: session.user.name };
  } catch {
    return null;
  }
}
