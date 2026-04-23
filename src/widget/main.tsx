import { createRoot } from "react-dom/client";

import { mountQuestionerWidget } from "./mount-questioner-widget";
import "./styles.css";

const target = document.getElementById("app");

if (!target) {
  throw new Error('Questioner widget mount target "#app" was not found.');
}

mountQuestionerWidget({
  target,
  createRoot,
});
