export default function CardGridSkeleton({ count = 6, className = "gear-catalog-grid" }) {
  return (
    <div className={className} aria-busy="true" aria-label="Đang tải...">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="panel"
          style={{
            padding: 0,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            minHeight: "320px",
          }}
        >
          <div
            style={{
              height: "170px",
              background: "var(--mist, rgba(128, 128, 128, 0.14))",
              animation: "pulse 1.5s ease-in-out infinite",
            }}
          />
          <div style={{ padding: "1rem", display: "flex", flexDirection: "column", gap: "0.65rem", flex: 1 }}>
            <div style={{ height: "18px", width: "75%", borderRadius: "6px", background: "var(--mist, rgba(128, 128, 128, 0.14))" }} />
            <div style={{ height: "14px", width: "55%", borderRadius: "6px", background: "var(--mist, rgba(128, 128, 128, 0.12))" }} />
            <div style={{ height: "14px", width: "90%", borderRadius: "6px", background: "var(--mist, rgba(128, 128, 128, 0.12))" }} />
            <div style={{ marginTop: "auto", height: "36px", width: "100%", borderRadius: "10px", background: "var(--mist, rgba(128, 128, 128, 0.16))" }} />
          </div>
        </div>
      ))}
    </div>
  );
}
