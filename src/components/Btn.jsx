import React from "react";
import "./Btn.css";

export function Btn({ onClick, children, color = "#1e293b" }) {
  return (
    <button
      onClick={onClick}
      className="glow-btn"
      style={{
        background: color,
        border: `2px solid ${color}`,
        color: "#e2e8f0",
        padding: "6px 10px",
        borderRadius: 6,
        fontSize: 11,
        cursor: "pointer",
        fontWeight: 600,
        marginBottom: 4,
        width: "100%",
        textAlign: "left",
        transition: "all 0.3s ease",
        boxShadow: `0 0 15px ${color}70, 0 0 30px ${color}40, inset 0 0 10px ${color}50`,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.opacity = "0.95";
        e.currentTarget.style.boxShadow = `0 0 25px ${color}90, 0 0 45px ${color}60, inset 0 0 15px ${color}70`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.opacity = "1";
        e.currentTarget.style.boxShadow = `0 0 15px ${color}70, 0 0 30px ${color}40, inset 0 0 10px ${color}50`;
      }}
    >
      {children}
    </button>
  );
}
