import { useEffect } from "react";

export default function GoogleTranslate() {
  useEffect(() => {
    window.googleTranslateElementInit = () => {
      if (
        window.google &&
        window.google.translate &&
        window.google.translate.TranslateElement
      ) {
        const element = document.getElementById(
          "google_translate_element"
        );

        if (element && element.children.length === 0) {
          new window.google.translate.TranslateElement(
            {
              pageLanguage: "en",
              includedLanguages:
                "en,hi,te,ta,kn,ml,bn,gu,mr,pa,ur",
              autoDisplay: false,
            },
            "google_translate_element"
          );
        }
      }
    };

    if (!document.getElementById("google-translate-script")) {
      const script = document.createElement("script");

      script.id = "google-translate-script";
      script.src =
        "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;

      document.body.appendChild(script);
    } else {
      // Script already exists
      if (
        window.google &&
        window.google.translate
      ) {
        window.googleTranslateElementInit();
      }
    }

    return () => {
      // Do not remove the Google script.
    };
  }, []);

  return (
    <div
      id="google_translate_element"
      style={{
        position: "fixed",
        bottom: "20px",
        right: "20px",
        zIndex: 9999,
        background: "#ffffff",
        padding: "8px",
        borderRadius: "8px",
        boxShadow: "0 2px 10px rgba(0,0,0,0.15)",
      }}
    />
  );
}