import React, { useEffect, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Camera, Keyboard, X } from "lucide-react-native";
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
          <View style={styles.webNotice}>
            <Keyboard size={32} color={PALETTE.caramelLight} />
            <Text style={styles.permText}>{t("scanner.webNotice")}</Text>
          </View>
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
    paddingTop: 56,
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 18,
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
  webNotice: {
    flex: 1,
    borderRadius: 24,
    backgroundColor: PALETTE.espressoSecondary,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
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
  manualBox: {
    marginTop: 18,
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
