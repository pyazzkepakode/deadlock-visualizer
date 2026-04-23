import { useState, useEffect } from "react";
import DeadlockViz from "./DeadlockViz";
import "./App.css";

export default function App() {
  const [showApp, setShowApp] = useState(false);
  const [displayedText, setDisplayedText] = useState("");
  const fullText = "Understand resource allocation and deadlock detection.";

  useEffect(() => {
    if (showApp) return;

    let index = 0;
    const interval = setInterval(() => {
      if (index < fullText.length) {
        setDisplayedText(fullText.substring(0, index + 1));
        index++;
      } else {
        clearInterval(interval);
      }
    }, 50);

    return () => clearInterval(interval);
  }, [showApp, fullText]);

  return (
    <div className="app-container">
      {!showApp && (
        <div className="intro-page" onClick={() => setShowApp(true)}>
          <div className="intro-background"></div>
          <div className="intro-content">
            <h1 className="intro-title">DeadlockViz</h1>
            <p className="intro-tagline">{displayedText}</p>
            <p className="intro-cta">Click anywhere to begin</p>
          </div>
        </div>
      )}
      
      {showApp && (
        <div className="app-slide-in">
          <DeadlockViz />
        </div>
      )}
    </div>
  );
}
