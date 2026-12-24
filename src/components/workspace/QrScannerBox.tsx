import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, ImageUp, Keyboard } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseQrPayload, type QrConnectTarget } from "@/lib/p2pProfileSync";

interface QrScannerBoxProps {
  onDetected: (target: QrConnectTarget) => void;
}

export function QrScannerBox({ onDetected }: QrScannerBoxProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [scanError, setScanError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let rafId = 0;
    let stream: MediaStream | null = null;

    const startCamera = async () => {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setCameraError("Camera not available in this browser.");
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();

        const tick = () => {
          if (!active) return;
          const v = videoRef.current;
          const c = canvasRef.current;
          if (v && c && v.readyState === v.HAVE_ENOUGH_DATA) {
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            const ctx = c.getContext("2d", { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(v, 0, 0, c.width, c.height);
              const imageData = ctx.getImageData(0, 0, c.width, c.height);
              const code = jsQR(
                imageData.data,
                imageData.width,
                imageData.height,
                { inversionAttempts: "dontInvert" }
              );
              if (code?.data) {
                const target = parseQrPayload(code.data);
                if (target) {
                  active = false;
                  stream?.getTracks().forEach((t) => t.stop());
                  onDetected(target);
                  return;
                }
              }
            }
          }
          rafId = requestAnimationFrame(tick);
        };

        rafId = requestAnimationFrame(tick);
      } catch {
        if (active) {
          setCameraError(
            "Camera permission denied or unavailable. Upload a QR image or enter the code below."
          );
        }
      }
    };

    void startCamera();

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onDetected]);

  const handleUploadQrImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height);
        if (code?.data) {
          const target = parseQrPayload(code.data);
          if (target) {
            onDetected(target);
            return;
          }
        }
        setScanError("No valid Let's Do It QR code found in this image.");
      };
      img.src = String(reader.result ?? "");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setScanError(null);
    const target = parseQrPayload(manualCode);
    if (!target) {
      setScanError("Invalid peer code. Paste the full code from the Share QR screen.");
      return;
    }
    onDetected(target);
  };

  return (
    <div className="flex flex-col gap-3">
      {!cameraError ? (
        <div className="relative mx-auto aspect-square w-full max-w-[280px] overflow-hidden rounded-2xl border border-white/15 bg-black">
          <video
            ref={videoRef}
            playsInline
            muted
            className="size-full object-cover"
          />
          <canvas ref={canvasRef} className="hidden" />
          {/* Scanner reticle */}
          <div className="pointer-events-none absolute inset-6 rounded-xl border-2 border-white/60 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
          <div className="pointer-events-none absolute right-3 bottom-2.5 left-3 flex items-center justify-center gap-1.5 rounded-full bg-black/70 px-3 py-1 text-[11px] text-white/85 backdrop-blur-sm">
            <Camera className="size-3.5" />
            <span>Point camera at the Share QR code</span>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border/70 bg-muted/20 p-5 text-center">
          <Camera className="size-6 text-muted-foreground" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            {cameraError}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleUploadQrImage}
          className="hidden"
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          className="gap-1.5 text-xs"
        >
          <ImageUp className="size-3.5" />
          Upload QR Image
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => setManualOpen((o) => !o)}
          className="gap-1.5 text-xs"
        >
          <Keyboard className="size-3.5" />
          Enter Code
        </Button>
      </div>

      {manualOpen && (
        <form onSubmit={handleManualSubmit} className="flex gap-2">
          <Input
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="letsdoit-p2p:..."
            className="h-8 font-mono text-xs"
          />
          <Button type="submit" size="sm" className="h-8 text-xs">
            Connect
          </Button>
        </form>
      )}

      {scanError && (
        <p className="text-center text-xs text-destructive">{scanError}</p>
      )}
    </div>
  );
}
