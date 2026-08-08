import { ImageResponse } from "next/og";

export const alt = "Ballast — a load balancer for three engines";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The share card is the ballast meter itself: three lane segments against a hard capacity
 * notch. Drawn with plain boxes and system type so it renders without fetching a font.
 */
export default function OpengraphImage() {
  const panel = "#15181A";
  const ink = "#E9ECEA";
  const dim = "#8C9499";
  const rule = "#2C3235";
  const lanes = [
    { color: "#5E8C63", width: 300 },
    { color: "#5A81C4", width: 200 },
    { color: "#C9614A", width: 260 },
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: panel,
          padding: 72,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <div style={{ width: 44, height: 11, background: "#5E8C63" }} />
            <div style={{ width: 27, height: 11, background: "#5A81C4" }} />
            <div style={{ width: 57, height: 11, background: "#C9614A" }} />
          </div>
          <div style={{ fontSize: 34, color: ink, fontWeight: 700, letterSpacing: -0.5 }}>
            Ballast
          </div>
          <div
            style={{
              fontSize: 20,
              color: dim,
              letterSpacing: 2,
              textTransform: "uppercase",
              marginLeft: 8,
            }}
          >
            Body · Mind · Work
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 60,
              color: ink,
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: -1.5,
              maxWidth: 980,
            }}
          >
            Three engines, one day, one energy budget.
          </div>
          <div style={{ fontSize: 30, color: dim, marginTop: 22, maxWidth: 900 }}>
            It decides what today can hold, keeps a floor in every lane, and says plainly
            what you are not doing.
          </div>
        </div>

        {/* the meter: lane segments, then the capacity notch, then overrun */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "stretch", height: 46 }}>
            {lanes.map((lane) => (
              <div
                key={lane.color}
                style={{ width: lane.width, background: lane.color, marginRight: 2 }}
              />
            ))}
            {/* the capacity notch sits flush against the last segment: exactly full */}
            <div style={{ width: 6, background: ink }} />
            <div style={{ width: 290, background: "#101315", border: `2px solid ${rule}` }} />
          </div>
          <div style={{ fontSize: 22, color: dim }}>
            10 points planned, 10 available. Exactly full.
          </div>
        </div>
      </div>
    ),
    size
  );
}
