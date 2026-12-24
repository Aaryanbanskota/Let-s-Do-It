import { useEffect, useRef, useState } from "react";
import Peer, { type DataConnection } from "peerjs";
import { CheckCircle2, Loader2, ShieldAlert, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ShareProfileCard,
  type ShareAnalyticsSnapshot,
} from "@/components/workspace/ShareProfileCard";
import {
  getApproxLocation,
  getDeviceLabel,
  P2P_PEER_OPTIONS,
  type P2PMessage,
  type QrConnectTarget,
} from "@/lib/p2pProfileSync";
import { playTickSound } from "@/lib/sound";
import type { SubjectItem, UserProfile } from "@/types/app";

interface P2PLoginModalProps {
  target: QrConnectTarget | null;
  playSound: boolean;
  onImportBackup: (json: string) => boolean;
  onClose: () => void;
}

type ModalPhase =
  | "connecting"
  | "awaiting_approval"
  | "confirm"
  | "importing"
  | "done"
  | "rejected"
  | "error";

export function P2PLoginModal({
  target,
  playSound,
  onImportBackup,
  onClose,
}: P2PLoginModalProps) {
  const [phase, setPhase] = useState<ModalPhase>("connecting");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [remotePreview, setRemotePreview] = useState<{
    profile: UserProfile;
    snapshot: ShareAnalyticsSnapshot;
    subjects: SubjectItem[];
  } | null>(null);

  const peerRef = useRef<Peer | null>(null);
  const connRef = useRef<DataConnection | null>(null);

  const cleanupPeer = () => {
    connRef.current?.close();
    connRef.current = null;
    peerRef.current?.destroy();
    peerRef.current = null;
  };

  useEffect(() => {
    if (!target) {
      cleanupPeer();
      setPhase("connecting");
      setRemotePreview(null);
      setErrorMsg(null);
      return;
    }

    let cancelled = false;
    cleanupPeer();
    setPhase("connecting");
    setRemotePreview(null);
    setErrorMsg(null);

    const connect = async () => {
      const deviceName = getDeviceLabel();
      const location = await getApproxLocation();
      if (cancelled) return;

      const peer = new Peer(P2P_PEER_OPTIONS);
      peerRef.current = peer;

      peer.on("open", () => {
        if (cancelled) return;
        const conn = peer.connect(target.peerId, { reliable: true });
        connRef.current = conn;

        conn.on("open", () => {
          if (cancelled) return;
          setPhase("awaiting_approval");
          const authMsg: P2PMessage = {
            type: "auth_request",
            token: target.token,
            deviceName,
            location,
          };
          conn.send(authMsg);
        });

        conn.on("data", (raw) => {
          if (cancelled) return;
          const msg = raw as P2PMessage;
          if (msg?.type === "auth_response") {
            if (msg.approved) {
              setRemotePreview({
                profile: msg.profile,
                snapshot: msg.snapshot,
                subjects: msg.subjects,
              });
              setPhase("confirm");
            } else {
              setPhase("rejected");
              cleanupPeer();
            }
          } else if (msg?.type === "backup") {
            const ok = onImportBackup(msg.json);
            if (ok) {
              setPhase("done");
            } else {
              setErrorMsg("Received invalid profile backup data.");
              setPhase("error");
            }
            cleanupPeer();
          }
        });

        conn.on("error", () => {
          if (cancelled) return;
          setErrorMsg(
            "Could not reach the other device. Make sure its QR screen is still open."
          );
          setPhase("error");
          cleanupPeer();
        });

        conn.on("close", () => {
          if (cancelled) return;
          setPhase((prev) =>
            prev === "connecting" ||
            prev === "awaiting_approval" ||
            prev === "importing"
              ? "error"
              : prev
          );
        });
      });

      peer.on("error", () => {
        if (cancelled) return;
        setErrorMsg(
          "Peer-to-peer connection failed. Please scan the QR code again."
        );
        setPhase("error");
        cleanupPeer();
      });
    };

    void connect();

    return () => {
      cancelled = true;
      cleanupPeer();
    };
  }, [target, onImportBackup]);

  const handleReject = () => {
    playTickSound(playSound);
    try {
      connRef.current?.send({
        type: "decision",
        accepted: false,
      } satisfies P2PMessage);
    } catch {
      // ignore
    }
    cleanupPeer();
    onClose();
  };

  const handleAccept = () => {
    playTickSound(playSound);
    setPhase("importing");
    try {
      connRef.current?.send({
        type: "decision",
        accepted: true,
      } satisfies P2PMessage);
    } catch {
      setErrorMsg("Connection lost before transfer could start.");
      setPhase("error");
      cleanupPeer();
    }
  };

  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-y-auto p-5 sm:max-w-[440px]">
        <DialogHeader className="sr-only">
          <DialogTitle>Account Login Confirmation</DialogTitle>
          <DialogDescription>
            Confirm the peer-to-peer account login and profile transfer.
          </DialogDescription>
        </DialogHeader>

        {phase === "connecting" && (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <Loader2 className="size-8 animate-spin text-primary" />
            <p className="text-sm font-semibold">Connecting peer-to-peer...</p>
            <p className="text-xs text-muted-foreground">
              Establishing a direct WebRTC connection with the sharing device.
            </p>
          </div>
        )}

        {phase === "awaiting_approval" && (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <div className="flex size-12 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400">
              <Loader2 className="size-6 animate-spin" />
            </div>
            <p className="text-sm font-semibold">
              Waiting for approval on the other device...
            </p>
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              Click <strong>Accept</strong> on the device showing the QR code to
              continue.
            </p>
          </div>
        )}

        {phase === "confirm" && remotePreview && (
          <div className="flex flex-col items-center gap-4">
            <p className="pr-6 text-center text-sm font-semibold">
              Is this the account you are trying to log in to?
            </p>

            <div className="flex w-full justify-center">
              <ShareProfileCard
                profile={remotePreview.profile}
                theme={remotePreview.profile.shareCardTheme ?? "dark"}
                metrics={
                  remotePreview.profile.shareCardMetrics ?? [
                    "today",
                    "totalTime",
                    "streak",
                    "subjects",
                  ]
                }
                snapshot={remotePreview.snapshot}
                subjects={remotePreview.subjects}
              />
            </div>

            <div className="flex w-full max-w-[380px] gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={handleReject}
                className="flex-1"
              >
                Reject
              </Button>
              <Button
                type="button"
                onClick={handleAccept}
                className="flex-1 font-semibold"
              >
                Accept
              </Button>
            </div>
          </div>
        )}

        {phase === "importing" && (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <Loader2 className="size-8 animate-spin text-primary" />
            <p className="text-sm font-semibold">
              Transferring your profile &amp; study data...
            </p>
          </div>
        )}

        {phase === "done" && (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <CheckCircle2 className="size-9 text-emerald-400" />
            <p className="text-base font-semibold text-emerald-300">
              Logged in! Profile synced.
            </p>
            <p className="text-xs text-muted-foreground">
              All subjects, study sessions, plans, and settings are now active
              on this device.
            </p>
            <Button type="button" onClick={onClose} className="mt-2 w-full">
              Continue to Workspace
            </Button>
          </div>
        )}

        {phase === "rejected" && (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <ShieldAlert className="size-8 text-amber-400" />
            <p className="text-sm font-semibold">Request Declined</p>
            <p className="text-xs text-muted-foreground">
              The other device declined the login request.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="mt-1"
            >
              Close
            </Button>
          </div>
        )}

        {phase === "error" && (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <XCircle className="size-8 text-destructive" />
            <p className="text-sm font-semibold text-destructive">
              Connection Failed
            </p>
            <p className="text-xs text-muted-foreground">
              {errorMsg ?? "Could not complete peer-to-peer transfer."}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="mt-1"
            >
              Close
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
