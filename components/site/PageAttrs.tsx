"use client";
/* Client half of <PageSetup>: applies the page's <html>/<body> attributes and
   its stylesheet list (<html data-css>) on client-side navigation, and takes
   them away again on unmount. (On a full page load the inline script that
   PageSetup renders has already done it before first paint.) */
import { useEffect, useLayoutEffect } from "react";
import { isLite, startLite } from "@/lib/stb/motion";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export interface PageAttrsProps {
  css: string;
  bodyClass?: string;
  bodyAttrs?: Record<string, string>;
  htmlAttrs?: Record<string, string>;
}

export default function PageAttrs({ css, bodyClass, bodyAttrs, htmlAttrs }: PageAttrsProps) {
  const key = JSON.stringify([css, bodyClass, bodyAttrs, htmlAttrs]);
  useIsoLayoutEffect(() => {
    const h = document.documentElement, b = document.body;
    const classes = (bodyClass || "").split(/\s+/).filter(Boolean);
    h.setAttribute("data-css", css);
    classes.forEach((c) => b.classList.add(c));
    Object.entries(bodyAttrs || {}).forEach(([k, v]) => b.setAttribute(k, v));
    Object.entries(htmlAttrs || {}).forEach(([k, v]) => h.setAttribute(k, v));
    // Lite mode: switch on the reduced-motion rules of this page's <style> too.
    if (isLite()) startLite();
    return () => {
      if (h.getAttribute("data-css") === css) h.removeAttribute("data-css");
      classes.forEach((c) => b.classList.remove(c));
      Object.keys(bodyAttrs || {}).forEach((k) => b.removeAttribute(k));
      Object.keys(htmlAttrs || {}).forEach((k) => h.removeAttribute(k));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}
