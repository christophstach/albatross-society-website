import { render, waitFor } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { I18nProvider, formatCurrency, formatNumber, useI18n, type Locale } from "./index";

function FallbackConsumer() {
  const i18n = useI18n();
  return (
    <div>
      <span data-testid="locale">{i18n.locale()}</span>
      <span data-testid="native">{i18n.meta().nativeName}</span>
      <span data-testid="site-name">{i18n.t("meta.siteName")}</span>
      <span data-testid="path">{i18n.localizePath("/tours")}</span>
      <span data-testid="path-zh">{i18n.localizePath("/tours", "zh-Hans")}</span>
      <span data-testid="number">{i18n.formatNumber(1234.5)}</span>
    </div>
  );
}

function ReactiveConsumer() {
  const i18n = useI18n();
  return (
    <div>
      <span data-testid="locale">{i18n.locale()}</span>
      <span data-testid="title">{i18n.t("meta.homeLabel")}</span>
      <span data-testid="skip">{i18n.t("a11y.skipToContent")}</span>
      <span data-testid="path">{i18n.localizePath("/tours")}</span>
      <span data-testid="currency">
        {i18n.formatCurrency(4500, "USD", { maximumFractionDigits: 0 })}
      </span>
    </div>
  );
}

function ValuePropConsumer() {
  const i18n = useI18n();
  return <span data-testid="not-found">{i18n.t("meta.notFoundTitle")}</span>;
}

describe("I18nProvider and useI18n", () => {
  it("falls back cleanly to DEFAULT_LOCALE when called outside I18nProvider", () => {
    const { getByTestId } = render(() => <FallbackConsumer />);
    expect(getByTestId("locale").textContent).toBe("en");
    expect(getByTestId("native").textContent).toBe("English");
    expect(getByTestId("site-name").textContent).toBe("Albatross Society");
    expect(getByTestId("path").textContent).toBe("/tours");
    expect(getByTestId("path-zh").textContent).toBe("/zh-hans/tours");
    expect(getByTestId("number").textContent).toBe(formatNumber("en", 1234.5));
  });

  it("reacts to Accessor<Locale> updates and syncs documentElement lang and dir", async () => {
    const [activeLocale, setActiveLocale] = createSignal<Locale>("en");

    const { getByTestId } = render(() => (
      <I18nProvider locale={activeLocale}>
        <ReactiveConsumer />
      </I18nProvider>
    ));

    expect(getByTestId("locale").textContent).toBe("en");
    expect(getByTestId("title").textContent).toBe("Home");
    expect(getByTestId("path").textContent).toBe("/tours");
    expect(getByTestId("currency").textContent).toBe(
      formatCurrency("en", 4500, "USD", { maximumFractionDigits: 0 }),
    );

    await waitFor(() => {
      expect(document.documentElement.lang).toBe("en");
      expect(document.documentElement.dir).toBe("ltr");
    });

    setActiveLocale("zh-Hans");
    flush();

    expect(getByTestId("locale").textContent).toBe("zh-Hans");
    expect(getByTestId("title").textContent).toBe("首页");
    expect(getByTestId("skip").textContent).toBe("跳至主要内容");
    expect(getByTestId("path").textContent).toBe("/zh-hans/tours");
    expect(getByTestId("currency").textContent).toBe(
      formatCurrency("zh-Hans", 4500, "USD", { maximumFractionDigits: 0 }),
    );

    await waitFor(() => {
      expect(document.documentElement.lang).toBe("zh-Hans");
      expect(document.documentElement.dir).toBe("ltr");
    });

    setActiveLocale("zh-Hant");
    flush();

    expect(getByTestId("locale").textContent).toBe("zh-Hant");
    expect(getByTestId("title").textContent).toBe("首頁");
    expect(getByTestId("skip").textContent).toBe("跳至主要內容");
    expect(getByTestId("path").textContent).toBe("/zh-hant/tours");

    await waitFor(() => {
      expect(document.documentElement.lang).toBe("zh-Hant");
      expect(document.documentElement.dir).toBe("ltr");
    });
  });

  it("supports passing a reactive locale value prop directly", async () => {
    const [activeLocale, setActiveLocale] = createSignal<Locale>("zh-Hant");

    const { getByTestId } = render(() => (
      <I18nProvider locale={activeLocale()}>
        <ValuePropConsumer />
      </I18nProvider>
    ));

    expect(getByTestId("not-found").textContent).toBe("找不到頁面");
    await waitFor(() => {
      expect(document.documentElement.lang).toBe("zh-Hant");
      expect(document.documentElement.dir).toBe("ltr");
    });

    setActiveLocale("zh-Hans");
    flush();

    expect(getByTestId("not-found").textContent).toBe("页面未找到");
    await waitFor(() => {
      expect(document.documentElement.lang).toBe("zh-Hans");
      expect(document.documentElement.dir).toBe("ltr");
    });
  });
});
