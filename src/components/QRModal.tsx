import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import QRCode from "react-native-qrcode-svg";
import { Gift, X } from "lucide-react-native";
import { PALETTE } from "@/constants/theme";
import { BrandLogo } from "@/components/BrandLogo";

interface QRModalProps {
  visible: boolean;
  onClose: () => void;
  cardCode: string;
  mode: "enlarge" | "redeem";
}

/**
 * Full-screen high-contrast QR modal:
 * - mode="enlarge": enlarged permanent QR code for easy scanning at the register
 * - mode="redeem": 2-minute one-time redemption code for claiming the 6th free cup
 */
export function QRModal({ visible, onClose, cardCode, mode }: QRModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [redeemToken, setRedeemToken] = useState("");

  useEffect(() => {
    if (!visible) return;
    if (mode === "redeem") {
      setSecondsLeft(120);
      const nonce = Math.floor(100000 + Math.random() * 900000);
      setRedeemToken(`QAZBEKS:REDEEM:${cardCode}:${nonce}`);
    }
  }, [visible, mode, cardCode]);

  useEffect(() => {
    if (!visible || mode !== "redeem") return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onClose();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [visible, mode, onClose]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTimer = `${mins}:${secs.toString().padStart(2, "0")}`;

  const qrValue = mode === "redeem" && redeemToken ? redeemToken : cardCode;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={12}>
            <X size={22} color={PALETTE.espresso} />
          </Pressable>

          <BrandLogo size={52} rounded style={{ marginBottom: 10 }} />

          {mode === "redeem" ? (
            <View style={styles.redeemBadge}>
              <Gift size={16} color="#FAF6F0" />
              <Text style={styles.redeemBadgeText}>
                6-я чашка бесплатно · {formattedTimer}
              </Text>
            </View>
          ) : null}

          <Text style={styles.title}>
            {mode === "redeem"
              ? "Покажите код бариста"
              : "Ваш постоянный QR-код"}
          </Text>
          <Text style={styles.subtitle}>
            {mode === "redeem"
              ? "Одноразовый код на выдачу 6-й классической чашки действует 2 минуты"
              : "Показывайте на кассе при каждой покупке тёплого кофе"}
          </Text>

          <View style={styles.qrFrame}>
            <QRCode
              value={qrValue || "QC-0000"}
              size={228}
              color={PALETTE.espresso}
              backgroundColor="#FFFFFF"
            />
          </View>

          <Text style={styles.cardCode}>{cardCode}</Text>

          <Pressable style={styles.doneBtn} onPress={onClose}>
            <Text style={styles.doneBtnText}>Закрыть</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(30, 22, 19, 0.78)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  sheet: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#FFFFFF",
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 22,
    alignItems: "center",
  },
  closeBtn: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: PALETTE.oatCream,
    alignItems: "center",
    justifyContent: "center",
  },
  redeemBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: PALETTE.evergreen,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    marginBottom: 14,
  },
  redeemBadgeText: {
    color: "#FAF6F0",
    fontSize: 13,
    fontWeight: "700",
  },
  title: {
    fontSize: 19,
    fontWeight: "700",
    color: PALETTE.espresso,
    textAlign: "center",
    marginTop: 6,
  },
  subtitle: {
    fontSize: 13,
    color: PALETTE.espressoMuted,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 20,
    lineHeight: 18,
  },
  qrFrame: {
    padding: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: PALETTE.divider,
  },
  cardCode: {
    marginTop: 16,
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: 1.4,
    color: PALETTE.espresso,
  },
  doneBtn: {
    marginTop: 20,
    width: "100%",
    backgroundColor: PALETTE.espresso,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  doneBtnText: {
    color: "#FAF6F0",
    fontSize: 15,
    fontWeight: "600",
  },
});
