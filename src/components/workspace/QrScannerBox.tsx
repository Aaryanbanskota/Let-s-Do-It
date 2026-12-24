import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, ImageUp, Keyboard, RefreshCw } from "lucide-react";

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
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const activeRef = useRef<boolean>(false);

  const [cameraState, setCameraState] = useState<
    "idle" | "starting" | "active" | "error"
  >("idle");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [scanError, setScanError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    activeRef.current = false;
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraError(null);
    setCameraState("starting");

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraState("error");
      setCameraError(
        "Camera API is unavailable (requires HTTPS or localhost). You can upload a QR image or paste the link below."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false,
      });

      streamRef.current = stream;
      activeRef.current = true;
      setCameraState("active");

      // Wait a tick for <video> element to mount
      requestAnimationFrame(async () => {
        const video = videoRef.current;
        if (!video || !activeRef.current) return;
        video.srcObject = stream;
        try {
          await video.play();
        } catch {
          // ignore autoplay error
        }

        const tick = () => {
          if (!activeRef.current) return;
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
                  stopCamera();
                  onDetected(target);
                  return;
                }
              }
            }
          }
          rafRef.current = requestAnimationFrame(tick);
        };

        rafRef.current = requestAnimationFrame(tick);
      });
    } catch {
      stopCamera();
      setCameraState("error");
      setCameraError(
        "Camera permission was blocked or dismissed. In Brave/Chrome, click the lock/camera icon in the address bar to allow Camera, then tap Retry—or upload a QR image below."
      );
    }
  }, [onDetected, stopCamera]);

  // Auto-start only if camera permission is already granted; otherwise show explicit user-gesture button
  useEffect(() => {
    let mounted = true;
    if (navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "camera" as PermissionName })
        .then((status) => {
          if (mounted && status.state === "granted") {
            void startCamera();
          }
        })
        .catch(() => {});
    }
    return () => {
      mounted = false;
      stopCamera();
    };
  }, [startCamera, stopCamera]);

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
            stopCamera();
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
      setScanError(
        "Invalid link or code. Paste the full URL or code from the Share QR screen."
      );
      return;
    }
    stopCamera();
    onDetected(target);
  };

  return (
    <div className="flex flex-col gap-3">
      {cameraState === "active" ? (
        <div className="relative mx-auto aspect-square w-full max-w-[270px] overflow-hidden rounded-2xl border border-white/15 bg-black">
          <video
            ref={videoRef}
            playsInline
            muted
            className="size-full object-cover"
          />
          <canvas ref={canvasRef} className="hidden" />
          <div className="pointer-events-none absolute inset-6 rounded-xl border-2 border-white/60 shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" />
          <div className="pointer-events-none absolute right-3 bottom-2.5 left-3 flex items-center justify-center gap-1.5 rounded-full bg-black/70 px-3 py-1 text-[11px] text-white/85 backdrop-blur-sm">
            <Camera className="size-3.5" />
            <span>Point camera at the Share QR code</span>
          </div>
        </div>
      ) : cameraState === "error" ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border/70 bg-muted/20 p-5 text-center">
          <Camera className="size-6 text-muted-foreground" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            {cameraError}
          </p>
          <Button
            type="button"
            size="sm"
            onClick={() => void startCamera()}
            className="gap-1.5 text-xs"
          >
            <RefreshCw className="size-3.5" />
            Retry Camera Permission
          </Button>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border/70 bg-muted/20 p-6 text-center">
          <div className="flex size-12 items-center justify-center rounded-full border border-border/60 bg-background/70">
            <Camera className="size-5 text-primary" />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium">Scan QR Code with Camera</p>
            <p className="text-xs text-muted-foreground">
              Click below to grant camera permission and scan from another
              device.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            disabled={cameraState === "starting"}
            onClick={() => void startCamera()}
            className="gap-1.5 text-xs font-semibold"
          >
            <Camera className="size-3.5" />
            {cameraState === "starting"
              ? "Requesting Camera..."
              : "Enable Camera & Scan"}
          </Button>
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
          Enter Link / Code
        </Button>
      </div>

      {manualOpen && (
        <form onSubmit={handleManualSubmit} className="flex gap-2">
          <Input
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="https://.../import?peer=..."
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
