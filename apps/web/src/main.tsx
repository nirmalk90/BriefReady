import { createRoot } from "react-dom/client";
import { StrictMode } from "react";
import { Landing } from "./Landing";
import { Workspace } from "./Workspace";
import "./styles.css";
createRoot(document.getElementById("root")!).render(
  <StrictMode>{location.pathname === "/review" ? <Workspace /> : <Landing />}</StrictMode>,
);
