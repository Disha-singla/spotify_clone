import { useContext, useEffect, useRef } from "react";
import { PlayerContext } from "../context/PlayerContext";
import AudioVisualizer from "./AudioVisualizer";

const AudioVisualizer = () => {
  const canvasRef = useRef();
  const { audioRef, playStatus } = useContext(PlayerContext);
  const animFrameRef = useRef();
  const analyserRef = useRef();

  useEffect(() => {
    if (!audioRef.current) return;

    const ctx = new AudioContext();
    const source = ctx.createMediaElementSource(audioRef.current);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    source.connect(analyser);
    analyser.connect(ctx.destination);
    analyserRef.current = analyser;

    const canvas = canvasRef.current;
    const draw = () => {
      const freqData = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(freqData);
      const canvasCtx = canvas.getContext("2d");
      canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
      const barWidth = canvas.width / freqData.length;
      freqData.forEach((val, i) => {
        const barHeight = (val / 255) * canvas.height;
        canvasCtx.fillStyle = `rgba(29, 185, 84, ${val / 255})`;
        canvasCtx.fillRect(
          i * barWidth,
          canvas.height - barHeight,
          barWidth - 1,
          barHeight,
        );
      });
      animFrameRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animFrameRef.current);
      ctx.close();
    };
  }, []);

  return <canvas ref={canvasRef} width={300} height={60} className="rounded" />;
};

export default AudioVisualizer;
