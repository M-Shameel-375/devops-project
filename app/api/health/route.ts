export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({
    status: "ok",
    version: process.env.APP_VERSION ?? "v1.0.0",
    time: new Date().toISOString(),
  });
}
