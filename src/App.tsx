import { Loading } from "solid-js";
import { SeoHead } from "./lib/SeoHead";
import { Router } from "./router";
import "./styles/index.css";

export default function App() {
  return (
    <Router>
      {(props) => (
        <>
          <SeoHead />
          <a class="skip-link" href="#main-content">
            Skip to main content
          </a>
          <main id="main-content" tabindex={-1}>
            <Loading fallback={<output aria-live="polite">Loading…</output>}>
              {props.children}
            </Loading>
          </main>
        </>
      )}
    </Router>
  );
}
