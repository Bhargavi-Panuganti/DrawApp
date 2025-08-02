import React, { useState, useRef, useEffect } from 'react';
import { Stage, Layer, Line, Rect, Circle } from 'react-konva';
import { useNavigate } from 'react-router-dom';
import {
  FaPen, FaEraser, FaSquare, FaRegCircle, FaDrawPolygon,
  FaLongArrowAltRight, FaSlash
} from 'react-icons/fa';

import { collection, where, addDoc, getDocs, query, orderBy, limit, serverTimestamp } from 'firebase/firestore';
import { useAuthState } from 'react-firebase-hooks/auth';
import { firestore, auth } from '../firebase';

import { io } from 'socket.io-client';
const socket = io('http://localhost:5000');

const iconMap = {
  pen: <FaPen />,
  eraser: <FaEraser />,
  rect: <FaSquare />,
  square: <FaSquare />,
  circle: <FaRegCircle />,
  triangle: <FaDrawPolygon />,
  arrow: <FaLongArrowAltRight />,
  line: <FaSlash />
};

const DrawingCanvas = () => {
  const [lines, setLines] = useState([]);
  const [shapes, setShapes] = useState([]);
  const [currentShape, setCurrentShape] = useState(null);
  const [fillColor, setFillColor] = useState('transparent');
  const [color, setColor] = useState('#000000');
  const [tool, setTool] = useState('pen');
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [startPos, setStartPos] = useState(null);
  const isDrawing = useRef(false);
  const [user] = useAuthState(auth);
  const navigate = useNavigate();

  useEffect(() => {
    const stored = localStorage.getItem('loadedDrawing');
    if (stored) {
      const data = JSON.parse(stored);
      setLines(data.lines || []);
      setShapes(data.shapes || []);
      localStorage.removeItem('loadedDrawing');
    }
  }, []);

  // 🎯 Socket listeners
  useEffect(() => {
    socket.on('remote-draw-line', (line) => {
      setLines(prev => [...prev, line]);
    });

    socket.on('remote-draw-shape', (shape) => {
      setShapes(prev => [...prev, shape]);
    });

    return () => {
      socket.off('remote-draw-line');
      socket.off('remote-draw-shape');
    };
  }, []);

  const handleMouseDown = (e) => {
    const pos = e.target.getStage().getPointerPosition();
    if (!pos) return;
    isDrawing.current = true;
    setStartPos(pos);

    if (tool === "pen" || tool === "eraser") {
      const newLine = { tool, points: [pos.x, pos.y], color, strokeWidth };
      setLines(prev => [...prev, newLine]);
      socket.emit('draw-line', newLine); // 🚀 Emit line start
    }
  };

  const handleMouseMove = (e) => {
    if (!isDrawing.current) return;
    const point = e.target.getStage().getPointerPosition();
    if (!point) return;

    if (tool === 'pen' || tool === 'eraser') {
      setLines(prevLines => {
        const lastLine = { ...prevLines[prevLines.length - 1] };
        lastLine.points = [...lastLine.points, point.x, point.y];
        const updated = [...prevLines.slice(0, -1), lastLine];
        socket.emit('draw-line', lastLine); // 🔁 Emit updates
        return updated;
      });
    } else {
      const newShape = {
        tool,
        color,
        fill: fillColor,
        strokeWidth,
        x: startPos.x,
        y: startPos.y,
        width: point.x - startPos.x,
        height: point.y - startPos.y
      };
      setCurrentShape(newShape);
    }
  };

  const handleMouseUp = (e) => {
    isDrawing.current = false;
    if (!startPos) return;

    if (["rect", "square", "circle", "triangle", "arrow", "line"].includes(tool)) {
      const pos = e.target.getStage().getPointerPosition();
      if (!pos) return;

      const shape = {
        tool,
        color,
        fill: fillColor,
        strokeWidth,
        x: startPos.x,
        y: startPos.y,
        width: pos.x - startPos.x,
        height: pos.y - startPos.y
      };

      setShapes(prev => [...prev, shape]);
      socket.emit('draw-shape', shape); // 🚀 Emit shape
      setCurrentShape(null);
    }

    setStartPos(null);
  };

  const handleClear = () => {
    setLines([]);
    setShapes([]);
  };

  const handleUndo = () => {
    if (shapes.length > 0) setShapes(shapes.slice(0, -1));
    else setLines(lines.slice(0, -1));
  };

  const handleExport = () => {
    const uri = document.querySelector('canvas').toDataURL();
    const link = document.createElement('a');
    link.download = 'drawing.png';
    link.href = uri;
    link.click();
  };

  const handleSave = async () => {
    if (!user) return alert("Please login to save drawings.");
    try {
      await addDoc(collection(firestore, 'drawings'), {
        userId: user.uid,
        lines,
        shapes,
        createdAt: serverTimestamp()
      });
      alert("Saved successfully!");
    } catch (error) {
      console.error("Firestore Save Error:", error);
      alert("Failed to save drawing...");
    }
  };

  const handleLoad = async () => {
    if (!user) return alert("Please login to load drawings.");
    try {
      const q = query(
        collection(firestore, 'drawings'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc'),
        limit(1)
      );
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) return alert("No drawings found.");

      const data = querySnapshot.docs[0].data();
      setLines(data.lines || []);
      setShapes(data.shapes || []);
      alert("Loaded your last drawing!");
    } catch (error) {
      console.error("Firestore Load Error:", error);
      alert("Failed to load your drawing...");
    }
  };

  const tools = ['pen', 'eraser', 'rect', 'square', 'circle', 'triangle', 'arrow', 'line'];

  return (
    <div>
      <div style={{ display: 'flex', gap: '10px', marginBottom: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
        {tools.map((t) => (
          <button
            key={t}
            onClick={() => setTool(t)}
            style={{ background: tool === t ? '#ddd' : 'white', border: '1px solid #ccc', padding: '8px', borderRadius: '4px', cursor: 'pointer', fontSize: '18px' }}
            title={t.charAt(0).toUpperCase() + t.slice(1)}
          >
            {iconMap[t]}
          </button>
        ))}

        <label>
          Stroke:
          <input type="range" min={1} max={20} value={strokeWidth} onChange={(e) => setStrokeWidth(Number(e.target.value))} style={{ marginLeft: '5px' }} />
        </label>

        <label>
          Fill:
          <input type="color" onChange={(e) => setFillColor(e.target.value)} value={fillColor === 'transparent' ? '#ffffff' : fillColor} />
        </label>

        <label>
          Outline:
          <input type="color" onChange={(e) => setColor(e.target.value)} value={color} />
        </label>

        <button onClick={handleUndo}>Undo</button>
        <button onClick={handleClear}>Clear</button>
        <button onClick={handleExport}>Export</button>
        <button onClick={handleSave}>Save Drawing</button>
        <button onClick={handleLoad}>Load Last</button>
        <button onClick={() => navigate('/dashboard')}>Go to Dashboard</button>
      </div>

      <Stage
        width={window.innerWidth}
        height={window.innerHeight - 100}
        onMouseDown={handleMouseDown}
        onMousemove={handleMouseMove}
        onMouseup={handleMouseUp}
        style={{ border: '1px solid gray' }}
      >
        <Layer>
          {lines.map((line, i) => (
            <Line
              key={i}
              points={line.points}
              stroke={line.tool === 'eraser' ? '#ffffff' : line.color}
              strokeWidth={line.tool === 'eraser' ? 15 : line.strokeWidth}
              tension={0.5}
              lineCap="round"
              globalCompositeOperation={line.tool === 'eraser' ? 'destination-out' : 'source-over'}
            />
          ))}

          {shapes.map((shape, i) => {
            const { x, y, width, height, color, tool, fill, strokeWidth } = shape;
            switch (tool) {
              case 'rect':
              case 'square': {
                const size = tool === 'square' ? Math.abs(width) : width;
                const heightSize = tool === 'square' ? size : height;
                return <Rect key={i} x={x} y={y} width={size} height={heightSize} stroke={color} strokeWidth={strokeWidth} fill={fill} />;
              }
              case 'circle': {
                const radius = Math.sqrt((width ** 2 + height ** 2) / 4);
                return <Circle key={i} x={x + width / 2} y={y + height / 2} radius={radius} stroke={color} strokeWidth={strokeWidth} fill={fill} />;
              }
              case 'triangle': {
                return <Line key={i} points={[x, y, x + width, y, x, y + height]} stroke={color} strokeWidth={strokeWidth} closed fill={fill} />;
              }
              case 'arrow':
              case 'line': {
                return <Line key={i} points={[x, y, x + width, y + height]} stroke={color} strokeWidth={strokeWidth} pointerLength={tool === 'arrow' ? 10 : 0} pointerWidth={tool === 'arrow' ? 10 : 0} fill={fill} />;
              }
              default:
                return null;
            }
          })}

          {currentShape && (() => {
            const { x, y, width, height, color, tool, fill, strokeWidth } = currentShape;
            switch (tool) {
              case 'rect':
              case 'square': {
                const size = tool === 'square' ? Math.abs(width) : width;
                const heightSize = tool === 'square' ? size : height;
                return <Rect x={x} y={y} width={size} height={heightSize} stroke={color} strokeWidth={strokeWidth} dash={[10, 5]} fill={fill} />;
              }
              case 'circle': {
                const radius = Math.sqrt((width ** 2 + height ** 2) / 4);
                return <Circle x={x + width / 2} y={y + height / 2} radius={radius} stroke={color} strokeWidth={strokeWidth} dash={[10, 5]} fill={fill} />;
              }
              case 'triangle': {
                return <Line points={[x, y, x + width, y, x, y + height]} stroke={color} strokeWidth={strokeWidth} dash={[10, 5]} closed fill={fill} />;
              }
              case 'arrow':
              case 'line': {
                return <Line points={[x, y, x + width, y + height]} stroke={color} strokeWidth={strokeWidth} dash={[10, 5]} pointerLength={tool === 'arrow' ? 10 : 0} pointerWidth={tool === 'arrow' ? 10 : 0} fill={fill} />;
              }
              default:
                return null;
            }
          })()}
        </Layer>
      </Stage>
    </div>
  );
};

export default DrawingCanvas;
