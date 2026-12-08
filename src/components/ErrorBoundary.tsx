import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { PALETTE } from "@/constants/theme";
import {
  DEFAULT_LANGUAGE,
  translate,
  type AppLanguage,
} from "@/i18n/translations";

function getStoredLanguage(): AppLanguage {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    try {
      const v = window.localStorage?.getItem("qazbeks_language_v1");
      if (v === "kz" || v === "ru" || v === "en") return v;
    } catch {
      // ignore
    }
  }
  return DEFAULT_LANGUAGE;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  componentStack: string | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      componentStack: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    this.setState({
      error,
      componentStack: info?.componentStack ?? null,
    });
    if (typeof console !== "undefined") {
      console.error("[QAZBEK'S COFFEE ErrorBoundary]", error, info);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, componentStack: null });
    if (Platform.OS === "web" && typeof window !== "undefined") {
      window.location.reload();
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const lang = getStoredLanguage();
    const message =
      this.state.error?.message || translate(lang, "errorBoundary.unknown");
    const stack = this.state.error?.stack || this.state.componentStack || "";

    return (
      <View style={styles.root}>
        <View style={styles.card}>
          <Text style={styles.brand}>QAZBEK&apos;S COFFEE</Text>
          <Text style={styles.title}>
            {translate(lang, "errorBoundary.title")}
          </Text>
          <Text style={styles.message}>{message}</Text>

          {stack ? (
            <ScrollView style={styles.stackBox}>
              <Text style={styles.stackText} selectable>
                {stack}
              </Text>
            </ScrollView>
          ) : null}

          <Pressable style={styles.btn} onPress={this.handleReset}>
            <Text style={styles.btnText}>
              {translate(lang, "errorBoundary.reload")}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: PALETTE.oatCream,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 460,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: PALETTE.divider,
  },
  brand: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 2,
    color: PALETTE.caramel,
  },
  title: {
    marginTop: 6,
    fontSize: 20,
    fontWeight: "800",
    color: PALETTE.espresso,
  },
  message: {
    marginTop: 10,
    fontSize: 14,
    fontWeight: "600",
    color: PALETTE.danger,
    lineHeight: 20,
  },
  stackBox: {
    marginTop: 14,
    maxHeight: 200,
    backgroundColor: PALETTE.oatCream,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: PALETTE.divider,
  },
  stackText: {
    fontSize: 11,
    color: PALETTE.espressoMuted,
    fontFamily: Platform.OS === "web" ? "monospace" : undefined,
  },
  btn: {
    marginTop: 18,
    backgroundColor: PALETTE.espresso,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  btnText: {
    color: "#FAF6F0",
    fontSize: 15,
    fontWeight: "700",
  },
});
