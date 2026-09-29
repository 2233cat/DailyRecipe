import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { Capacitor } from "@capacitor/core";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { PushNotifications } from "@capacitor/push-notifications";
import { Share } from "@capacitor/share";
import { registerDeviceToken } from "../features/notifications/api/notification-repository";

let pushListenersRegistered = false;

export function isNativePlatform() {
  return Capacitor.isNativePlatform();
}

function base64ToFile(base64: string, format = "jpeg") {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new File([bytes], `pantry-${Date.now()}.${format}`, { type: `image/${format}` });
}

export async function capturePantryPhoto() {
  if (!isNativePlatform()) return null;
  const photo = await Camera.getPhoto({
    quality: 88,
    allowEditing: false,
    resultType: CameraResultType.Base64,
    source: CameraSource.Prompt,
  });
  return photo.base64String ? base64ToFile(photo.base64String, photo.format || "jpeg") : null;
}

export async function pickPantryPhoto() {
  if (!isNativePlatform()) return null;
  const photo = await Camera.getPhoto({
    quality: 88,
    allowEditing: false,
    resultType: CameraResultType.Base64,
    source: CameraSource.Photos,
  });
  return photo.base64String ? base64ToFile(photo.base64String, photo.format || "jpeg") : null;
}

export interface ShareImage {
  dataUrl: string;
  fileName: string;
}

export async function saveAndShareImages(images: ShareImage[], title: string) {
  if (!isNativePlatform()) return null;
  const saved = await Promise.all(
    images.map(async ({ dataUrl, fileName }) => {
      const base64 = dataUrl.split(",")[1];
      if (!base64) throw new Error("Invalid PNG data URL");
      return Filesystem.writeFile({
        path: `CookCook/${fileName}`,
        data: base64,
        directory: Directory.Documents,
        recursive: true,
      });
    }),
  );
  await Share.share({
    title,
    text: title,
    files: saved.map((file) => file.uri),
    dialogTitle: title,
  });
  return saved.map((file) => file.uri);
}

export async function shareText(title: string, text: string) {
  if (isNativePlatform()) {
    await Share.share({ title, text, dialogTitle: title });
    return;
  }
  if (navigator.share) {
    await navigator.share({ title, text });
    return;
  }
  throw new Error("Text sharing is not supported on this platform.");
}

export async function enableNativePush() {
  if (!isNativePlatform()) return false;
  let permission = await PushNotifications.checkPermissions();
  if (permission.receive === "prompt") {
    permission = await PushNotifications.requestPermissions();
  }
  if (permission.receive !== "granted") return false;

  if (!pushListenersRegistered) {
    pushListenersRegistered = true;
    await PushNotifications.addListener("registration", (token) => {
      void registerDeviceToken(token.value);
    });
    await PushNotifications.addListener("registrationError", () => {
      pushListenersRegistered = false;
    });
  }

  await PushNotifications.register();
  return true;
}
