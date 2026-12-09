"use client";

import { Button } from "@heroui/react";
import { addToast } from "@heroui/toast";
import { Icon } from "@iconify/react";
import { relaunch } from "@tauri-apps/plugin-process";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { useEffect, useState } from "react";

// Only the Windows desktop build (Tauri) can self-update; the web build renders nothing.
const isDesktopApp = () =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export default function DesktopUpdateButton() {
  const [update, setUpdate] = useState<Update | null>(null);
  const [percent, setPercent] = useState<number | null>(null);

  useEffect(() => {
    if (!isDesktopApp()) return;
    // A failed check (offline, GitHub down) must not disturb the user; they simply see no button.
    check()
      .then(setUpdate)
      .catch((err) => console.warn("Update check failed", err));
  }, []);

  if (!update) return null;

  const install = async () => {
    let total = 0;
    let done = 0;

    setPercent(0);
    try {
      // NSIS installs over the current version in place, keeping the user's data; no uninstall needed.
      await update.downloadAndInstall((event) => {
        if (event.event === "Started") total = event.data.contentLength ?? 0;
        if (event.event === "Progress" && total) {
          done += event.data.chunkLength;
          setPercent(Math.round((done / total) * 100));
        }
      });
      await relaunch();
    } catch (err) {
      setPercent(null);
      addToast({
        title: "Cập nhật thất bại",
        description: String(err),
        variant: "flat",
        color: "danger",
      });
    }
  };

  return (
    <Button
      color="warning"
      isLoading={percent !== null}
      size="sm"
      startContent={percent === null && <Icon icon="mdi:download" />}
      variant="flat"
      onPress={install}
    >
      {percent === null
        ? `Cập nhật v${update.version}`
        : `Đang cập nhật ${percent}%`}
    </Button>
  );
}
