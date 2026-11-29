"use client";

import { useEffect } from "react";
import { avviaScorrimento } from "./scorrimento";

/** Monta una volta lo scorrimento morbido per tutte le pagine */
export default function ScorrimentoMorbido() {
  useEffect(() => avviaScorrimento(), []);
  return null;
}
