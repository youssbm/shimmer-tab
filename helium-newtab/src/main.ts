import { mount } from "svelte";
import "@fontsource-variable/instrument-sans";
import "@imput/helium-prism/styles.css";
import "./lock.css";
import "./panel.css";
import "./lock";
import "./pointer";
import App from "./App.svelte";
import { applyCachedBrowserTheme } from "./theme";
import { reopenForFocus } from "./focus";

applyCachedBrowserTheme();

if (!reopenForFocus()) mount(App, { target: document.getElementById("app")! });
