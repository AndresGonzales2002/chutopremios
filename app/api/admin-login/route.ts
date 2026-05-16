import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const password = body.password;

    if (!password) {
      return NextResponse.json(
        { ok: false, message: "Ingresa la clave del administrador." },
        { status: 400 }
      );
    }

    if (password !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json(
        { ok: false, message: "Clave incorrecta." },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      ok: true,
      message: "Acceso concedido.",
    });

    response.cookies.set(
      "chutopremios_admin_session",
      process.env.ADMIN_SESSION_TOKEN || "",
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 8,
      }
    );

    return response;
  } catch (error) {
    console.error("Error admin login:", error);

    return NextResponse.json(
      { ok: false, message: "Error al iniciar sesión." },
      { status: 500 }
    );
  }
}