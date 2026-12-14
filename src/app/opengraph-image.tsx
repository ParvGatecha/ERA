import { ImageResponse } from "next/og";

export const alt = "ERA — Meet Every Version of Yourself";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background:
            "radial-gradient(circle at 80% 20%, rgba(229,201,155,0.22), transparent 55%), #0b0b0d",
          color: "#f6f4ef",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            fontSize: "24px",
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: "#e5c99b",
          }}
        >
          ERA · PERSONAL AI TRANSFORMATIONS
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "84px",
              lineHeight: 1.02,
              fontFamily: "Georgia, serif",
            }}
          >
            Meet every version of yourself.
          </div>
          <div
            style={{
              fontSize: "30px",
              color: "#b7b4c0",
            }}
          >
            One photo. Multiple universes. Discover your ERA.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "22px",
            color: "#9c9aa6",
          }}
        >
          <span>Cinematic · Vintage 1990s · Cyberpunk · Editorial</span>
          <span style={{ color: "#e5c99b" }}>era.studio</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
