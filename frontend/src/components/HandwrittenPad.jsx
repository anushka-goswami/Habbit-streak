import { Eraser, Save, Undo2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function HandwrittenPad({ onSave }) {
  const canvasRef = useRef(null);
  const [drawing, setDrawing] = useState(false);
  const [text, setText] = useState("");

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#16201f";
  }, []);

  function point(event) {
    const rect = canvasRef.current.getBoundingClientRect();
    const source = event.touches?.[0] || event;
    return { x: source.clientX - rect.left, y: source.clientY - rect.top };
  }

  function start(event) {
    event.preventDefault();
    const ctx = canvasRef.current.getContext("2d");
    const { x, y } = point(event);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setDrawing(true);
  }

  function move(event) {
    if (!drawing) return;
    event.preventDefault();
    const ctx = canvasRef.current.getContext("2d");
    const { x, y } = point(event);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
  }

  function saveNote() {
    onSave({
      title: text.trim().slice(0, 48) || "Task note",
      body: text,
      ink: canvasRef.current.toDataURL("image/png")
    });
    setText("");
    clearCanvas();
  }

  return (
    <section className="panel notepad">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Task Notepad</p>
          <h2>Write or draw a quick plan</h2>
        </div>
        <div className="icon-row">
          <button className="icon-button" onClick={clearCanvas} title="Clear ink">
            <Eraser size={18} />
          </button>
          <button className="icon-button" onClick={() => setText("")} title="Clear text">
            <Undo2 size={18} />
          </button>
          <button className="icon-button primary" onClick={saveNote} title="Save note">
            <Save size={18} />
          </button>
        </div>
      </div>
      <textarea
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Plan your next task..."
      />
      <canvas
        ref={canvasRef}
        width="740"
        height="260"
        onMouseDown={start}
        onMouseMove={move}
        onMouseUp={() => setDrawing(false)}
        onMouseLeave={() => setDrawing(false)}
        onTouchStart={start}
        onTouchMove={move}
        onTouchEnd={() => setDrawing(false)}
      />
    </section>
  );
}
