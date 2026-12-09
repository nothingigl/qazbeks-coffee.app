import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Camera, Image as ImageIcon, X } from "lucide-react-native";
import jsQR from "jsqr";
import { PALETTE } from "@/constants/theme";
import { useLanguage } from "@/contexts/LanguageContext";

interface CameraScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onScanned: (rawPayload: string) => void;
}

/**
 * Native-only camera view loaded lazily so expo-camera is never
 * evaluated or executed in a Web/PWA browser runtime.
 */
function NativeCameraScanner({
  onBarcode,
}: {
  onBarcode: (payload: { data: string }) => void;
}) {
  const { t } = useLanguage();
  const ExpoCamera = require("expo-camera");
  const { CameraView, useCameraPermissions } = ExpoCamera;
  const [permission, requestPermission] = useCameraPermissions();

  return (
    <View style={styles.cameraWrap}>
      {permission?.granted ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          onBarcodeScanned={onBarcode}
        />
      ) : (
        <View style={styles.permBox}>
          <Camera size={40} color={PALETTE.caramelLight} />
          <Text style={styles.permText}>{t("scanner.permText")}</Text>
          <Pressable style={styles.permBtn} onPress={requestPermission}>
            <Text style={styles.permBtnText}>{t("scanner.permBtn")}</Text>
          </Pressable>
        </View>
      )}
      <View style={styles.scanFrame} pointerEvents="none" />
    </View>
  );
}

type WebCamState = "idle" | "starting" | "active" | "denied" | "unsupported";

/**
 * Web & PWA camera QR scanner:
 * - Requests camera permission via browser's native dialog (Allow once / Always / Deny)
 * - Streams rear camera locally in-memory (never uploaded) and stops all tracks on close
 * - Decodes QR frames with native BarcodeDetector (fast) + jsQR fallback (all browsers incl. iOS Safari)
 * - Also supports scanning a QR directly from a screenshot / photo file
 */
function WebCameraScanner({
  visible,
  onBarcode,
}: {
  visible: boolean;
  onBarcode: (payload: { data: string }) => void;
}) {
  const { t } = useLanguage();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lockedRef = useRef(false);

  const [camState, setCamState] = useState<WebCamState>("idle");
  const [photoError, setPhotoError] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const emitCode = useCallback(
    (code: string) => {
      if (lockedRef.current || !code) return;
      lockedRef.current = true;
      stopCamera();
      onBarcode({ data: code });
    },
    [onBarcode, stopCamera]
  );

  const startScanLoop = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    // Use hardware BarcodeDetector when available, with jsQR universal fallback
    let detector: any = null;
    if (typeof window !== "undefined" && "BarcodeDetector" in window) {
      try {
        detector = new (window as any).BarcodeDetector({
          formats: ["qr_code"],
        });
      } catch {
        detector = null;
      }
    }

    intervalRef.current = setInterval(async () => {
      if (lockedRef.current) return;
      const video = videoRef.current;
      if (!video || video.readyState < 2 || !video.videoWidth) return;

      if (detector) {
        try {
          const codes = await detector.detect(video);
          if (codes && codes.length > 0 && codes[0].rawValue) {
            emitCode(codes[0].rawValue);
            return;
          }
        } catch {
          detector = null;
        }
      }

      const canvas = canvasRef.current;
      if (!canvas) return;
      const maxDim = 640;
      const scale = Math.min(
        1,
        maxDim / Math.max(video.videoWidth, video.videoHeight)
      );
      const w = Math.max(1, Math.floor(video.videoWidth * scale));
      const h = Math.max(1, Math.floor(video.videoHeight * scale));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;

      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, w, h);
      const imgData = ctx.getImageData(0, 0, w, h);
      const decoded = jsQR(imgData.data, w, h, {
        inversionAttempts: "dontInvert",
      });
      if (decoded?.data) {
        emitCode(decoded.data);
      }
    }, 160);
  }, [emitCode]);

  const startCamera = useCallback(async () => {
    setPhotoError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCamState("unsupported");
      return;
    }

    stopCamera();
    setCamState("starting");
    lockedRef.current = false;

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
      } catch {
        // Fallback to any available camera (e.g. laptop webcam)
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }

      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        video.setAttribute("playsinline", "true");
        video.muted = true;
        await video.play().catch(() => {});
      }
      setCamState("active");
      startScanLoop();
    } catch {
      stopCamera();
      setCamState("denied");
    }
  }, [startScanLoop, stopCamera]);

  useEffect(() => {
    if (!visible) {
      stopCamera();
      setCamState("idle");
      return;
    }

    lockedRef.current = false;
    setPhotoError(null);

    // If permission was already granted, auto-start immediately; otherwise
    // show the permission button or trigger native prompt cleanly.
    const navPerms = (navigator as any)?.permissions;
    if (navPerms?.query) {
      navPerms
        .query({ name: "camera" })
        .then((status: { state: string }) => {
          if (status.state === "granted") {
            startCamera();
          } else if (status.state === "denied") {
            setCamState("denied");
          } else {
            setCamState("idle");
          }
        })
        .catch(() => {
          setCamState("idle");
        });
    } else {
      setCamState("idle");
    }

    return () => {
      stopCamera();
    };
  }, [visible, startCamera, stopCamera]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const maxDim = 1200;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.floor(img.width * scale));
        const h = Math.max(1, Math.floor(img.height * scale));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        const decoded = jsQR(imgData.data, w, h, {
          inversionAttempts: "attemptBoth",
        });
        if (decoded?.data) {
          emitCode(decoded.data);
        } else {
          setPhotoError(t("scanner.photoNotFound"));
        }
      };
      if (typeof reader.result === "string") {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  return (
    <View style={styles.cameraWrap}>
      {/* Video element is always mounted so ref is ready when stream starts */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          opacity: camState === "active" ? 1 : 0,
        }}
      />
      <canvas ref={canvasRef} style={{ display: "none" }} />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoSelect}
        style={{ display: "none" }}
      />

      {camState === "active" ? (
        <>
          <View style={styles.scanFrame} pointerEvents="none" />
          <View style={styles.activeHintPill} pointerEvents="none">
            <Text style={styles.activeHintText}>{t("scanner.pointHint")}</Text>
          </View>
        </>
      ) : camState === "starting" ? (
        <View style={styles.permBox}>
          <ActivityIndicator size="large" color={PALETTE.caramelLight} />
          <Text style={styles.permText}>{t("scanner.starting")}</Text>
        </View>
      ) : (
        <View style={styles.permBox}>
          <Camera size={40} color={PALETTE.caramelLight} />
          <Text style={styles.permText}>
            {camState === "denied"
              ? t("scanner.denied")
              : camState === "unsupported"
                ? t("scanner.unsupported")
                : t("scanner.permText")}
          </Text>
          {camState !== "unsupported" ? (
            <Pressable style={styles.permBtn} onPress={startCamera}>
              <Text style={styles.permBtnText}>{t("scanner.permBtn")}</Text>
            </Pressable>
          ) : null}
        </View>
      )}

      {/* Upload screenshot / photo button */}
      <View style={styles.photoBtnWrap}>
        {photoError ? (
          <Text style={styles.photoErrorText}>{photoError}</Text>
        ) : null}
        <Pressable
          style={styles.photoBtn}
          onPress={() => fileInputRef.current?.click()}
        >
          <ImageIcon size={15} color="#FAF6F0" />
          <Text style={styles.photoBtnText}>{t("scanner.uploadPhoto")}</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function CameraScannerModal({
  visible,
  onClose,
  onScanned,
}: CameraScannerModalProps) {
  const { t } = useLanguage();
  const [scannedOnce, setScannedOnce] = useState(false);
  const [manualCode, setManualCode] = useState("QC-");

  useEffect(() => {
    if (visible) {
      setScannedOnce(false);
      setManualCode("QC-");
    }
  }, [visible]);

  const handleBarcode = ({ data }: { data: string }) => {
    if (scannedOnce || !data) return;
    setScannedOnce(true);
    onScanned(data);
  };

  const handleManualSubmit = () => {
    const trimmed = manualCode.trim().toUpperCase();
    if (trimmed.length < 4) return;
    onScanned(trimmed);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{t("scanner.title")}</Text>
          <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={10}>
            <X size={22} color="#FAF6F0" />
          </Pressable>
        </View>

        {Platform.OS !== "web" ? (
          <NativeCameraScanner onBarcode={handleBarcode} />
        ) : (
          <WebCameraScanner visible={visible} onBarcode={handleBarcode} />
        )}

        <View style={styles.manualBox}>
          <Text style={styles.manualLabel}>{t("scanner.manualLabel")}</Text>
          <View style={styles.manualRow}>
            <TextInput
              style={styles.input}
              value={manualCode}
              onChangeText={setManualCode}
              placeholder="QC-8492"
              placeholderTextColor="#7A6A60"
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={handleManualSubmit}
            />
            <Pressable style={styles.findBtn} onPress={handleManualSubmit}>
              <Text style={styles.findBtnText}>{t("scanner.findBtn")}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: PALETTE.espresso,
    paddingTop: 48,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  title: {
    color: "#FAF6F0",
    fontSize: 20,
    fontWeight: "700",
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: PALETTE.espressoSecondary,
    alignItems: "center",
    justifyContent: "center",
  },
  cameraWrap: {
    flex: 1,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#140F0D",
    alignItems: "center",
    justifyContent: "center",
  },
  scanFrame: {
    width: 220,
    height: 220,
    borderRadius: 24,
    borderWidth: 2.5,
    borderColor: PALETTE.caramelLight,
  },
  activeHintPill: {
    position: "absolute",
    top: 16,
    backgroundColor: "rgba(20, 15, 13, 0.72)",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  activeHintText: {
    color: "#FAF6F0",
    fontSize: 12,
    fontWeight: "600",
  },
  permBox: {
    alignItems: "center",
    padding: 24,
    gap: 14,
  },
  permText: {
    color: "#D5C7BC",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    maxWidth: 280,
  },
  permBtn: {
    backgroundColor: PALETTE.caramel,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  permBtnText: {
    color: "#FAF6F0",
    fontSize: 14,
    fontWeight: "700",
  },
  photoBtnWrap: {
    position: "absolute",
    bottom: 14,
    alignItems: "center",
    gap: 6,
  },
  photoErrorText: {
    color: "#F29B9B",
    backgroundColor: "rgba(20, 15, 13, 0.8)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    fontSize: 12,
    fontWeight: "600",
  },
  photoBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "rgba(30, 22, 19, 0.82)",
    borderWidth: 1,
    borderColor: "rgba(224, 154, 100, 0.5)",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  photoBtnText: {
    color: "#FAF6F0",
    fontSize: 12,
    fontWeight: "700",
  },
  manualBox: {
    marginTop: 16,
    backgroundColor: PALETTE.espressoSecondary,
    borderRadius: 20,
    padding: 16,
  },
  manualLabel: {
    color: "#B7A69B",
    fontSize: 13,
    marginBottom: 10,
  },
  manualRow: {
    flexDirection: "row",
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: PALETTE.espresso,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#46372F",
    color: "#FAF6F0",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: "600",
    letterSpacing: 1,
  },
  findBtn: {
    backgroundColor: PALETTE.caramel,
    borderRadius: 12,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  findBtnText: {
    color: "#FAF6F0",
    fontSize: 15,
    fontWeight: "700",
  },
});
