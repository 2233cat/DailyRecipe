import { useCatalogStore } from "../recipes/model/catalog-store";
import styles from "./PrivacyPage.module.css";

export function PrivacyPage() {
  const locale = useCatalogStore((state) => state.locale);
  const zh = locale === "zh-CN";
  return (
    <article className={styles.page}>
      <header>
        <p>CookCook · Privacy</p>
        <h1>{zh ? "隐私与数据说明" : "Privacy and Data"}</h1>
      </header>

      <section>
        <h2>{zh ? "我们保存什么" : "What we store"}</h2>
        <p>
          {zh
            ? "账号信息、菜谱收藏、冰箱库存、提醒偏好和拍照生成的识别草稿。原图保存在私有对象存储中。"
            : "Account details, recipe favorites, pantry inventory, reminder preferences, and recognition drafts. Original images stay in private object storage."}
        </p>
      </section>

      <section>
        <h2>{zh ? "保存期限" : "Retention"}</h2>
        <p>
          {zh
            ? "正常使用的识别原图最多保存 7 天；删除账号后生产个人数据在 7 天内删除；加密备份最多保留 30 天且不用于业务读取。"
            : "Original recognition images are kept for at most 7 days. Personal production data is deleted within 7 days after account deletion. Encrypted backups are kept for at most 30 days and are not used for business reads."}
        </p>
      </section>

      <section>
        <h2>{zh ? "模型调用" : "Model processing"}</h2>
        <p>
          {zh
            ? "图片只发送给已配置的视觉和 OCR Provider 用于本次识别。未经授权不会用于模型训练。"
            : "Images are sent only to the configured vision and OCR providers for this recognition task. They are not used for model training without authorization."}
        </p>
      </section>

      <section>
        <h2>{zh ? "删除账号" : "Account deletion"}</h2>
        <p>
          {zh
            ? "可以在设置页删除账号。删除操作会级联清除个人业务数据，并从服务端删除认证账号。"
            : "You can delete your account in Settings. Deletion cascades personal business data and removes the authentication account on the server."}
        </p>
      </section>
    </article>
  );
}
