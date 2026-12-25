import i18n from "i18next";
import { initReactI18next } from "react-i18next";

export type AppLanguage = "id" | "en";

const LANG_STORAGE_KEY = "krum_lang";

function getInitialLanguage(): AppLanguage {
  if (typeof window === "undefined") return "id";
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    return saved === "en" ? "en" : "id";
  } catch {
    return "id";
  }
}

const resources = {
  id: {
    translation: {
      brand_tagline: "bagi sampai remah",
      dict_word: "/krum/",
      dict_pos: "nomina",
      dict_meaning: "Remah kecil dari sebuah jamuan; patungan adil sampai rupiah terakhir.",

      // Landing
      landing_badge: "Gratis • Tanpa Akun • Privat",
      landing_title_prefix: "Cara paling santai buat ",
      landing_title_serif: "bagi tagihan sampai rata.",
      landing_desc:
        "Tarik item makanan ke teman di kanvas interaktif, scan struk otomatis dengan AI, dan bagikan rekap rapi langsung ke grup chat. Semua data tersimpan lokal di perangkatmu.",
      landing_cta: "Cobain Krum Gratis",
      landing_cta_prefix: "Cobain",
      landing_cta_suffix: "Gratis",
      landing_open_app: "Buka App",
      landing_preview_caption: "Contoh rekap siap kirim ke grup WhatsApp",
      feat_1_title: "Drag atau 1-Tap Bagi",
      feat_1_desc: "Tarik garis fisik ke teman, atau cukup tap item untuk langsung bagi rata seketika.",
      feat_2_title: "Scan Struk Cerdas",
      feat_2_desc: "Sistem BYOK Gemini AI yang paham paket menu, PB1, service charge, diskon, & pembulatan.",
      feat_3_title: "Tanpa Akun & Privat",
      feat_3_desc: "Tanpa login, tanpa database server. Riwayat banyak bill tersimpan aman di browsermu.",
      feat_4_title: "Rekap & Info Transfer",
      feat_4_desc: "Lengkap dengan badge Si Sultan, info Yang Nalangin, QR code lokal, gambar & teks WA.",

      // Workspace chrome
      undo: "Undo",
      home_tooltip: "Halaman Utama",
      settings_tooltip: "Pengaturan API Key",
      settings_title: "Gemini API Key (BYOK)",
      settings_desc:
        "API key Google AI Studio kamu disimpan lokal di browser ini dan dikirim langsung ke endpoint resmi Google Gemini.",
      settings_placeholder: "Tempel Gemini API Key di sini",
      settings_clear: "Hapus Key",

      // Bill history
      new_bill: "Baru",
      new_bill_default: "Nongkrong Baru",
      bill_placeholder: "Nama tempat / bill (mis. Kopi & Bakmi Menteng)",
      bill_aria: "Nama tagihan atau restoran",
      delete_bill_aria: "Hapus bill ini",
      confirm_clear_canvas: "Hapus semua item dan teman di bill ini?",
      clear_bill: "Kosongkan",
      reset_confirm_short: "Yakin?",

      // Tabs
      tab_items: "Item",
      tab_crew: "Grup",
      tab_recap: "Rekap",

      // Scanner
      scan_title: "Scan Struk",
      scan_subtitle: "Upload foto struk untuk ekstrak item otomatis",
      scan_missing_key: "Masukkan API Key Google AI Studio di Pengaturan terlebih dahulu.",
      scan_stage_1: "Memproses foto...",
      scan_stage_2: "Membaca isi struk...",
      scan_stage_3: "Mengekstrak harga & pajak...",
      scan_stage_4: "Memverifikasi total...",
      scan_done: "{{count}} item berhasil ditambahkan!",
      scan_error: "Gagal membaca struk. Pastikan foto cukup jelas dan coba lagi.",
      scan_file_aria: "Pilih foto struk untuk dipindai",

      // Items tab
      add_item_title: "Tambah Item",
      split_all_items: "Bagi Rata Semua",
      item_name_placeholder: "Nama item (mis. Bakmi Ayam)",
      item_name_aria: "Nama item",
      item_qty_aria: "Jumlah item",
      item_price_placeholder: "Harga",
      item_price_aria: "Harga satuan item",
      add_btn: "Tambah",
      items_list_title: "Daftar Item",
      no_items_desc: "Belum ada item nih. Scan struk atau tambah manual di atas!",
      unassigned: "Belum dibagi",
      split_all: "Bagi Rata",
      split_count_label: "Bagi {{count}} org",
      each_short: "org",
      delete_item_aria: "Hapus item",

      // Charges
      charges_title: "Pajak, Servis & Lainnya",
      tax_label: "Pajak (PB1/PPN)",
      service_label: "Biaya Servis",
      discount_label: "Diskon",
      other_fees_label: "Biaya Lain",
      additions_total: "Total penyesuaian",

      // Crew tab
      payer_title: "Yang Nalangin (Pembayar)",
      payer_label: "Pilih yang bayar dulu",
      payment_note_label: "Info Transfer / E-Wallet / QRIS",
      payment_note_placeholder: "mis. BCA 1234-5678-90 a.n. Siti",
      add_friend_title: "Tambah Teman",
      friend_name_placeholder: "Nama teman (mis. Rina)",
      friend_name_aria: "Nama teman",
      choose_emoji: "Pilih Avatar",
      choose_color: "Pilih Warna",
      crew_list_title: "Daftar Teman",
      no_crew_desc: "Belum ada teman di grup ini. Yuk tambahin dulu!",
      payer_chip: "Nalangin",
      delete_friend_aria: "Hapus teman",
      edit_friend_aria: "Edit teman",
      save_btn: "Simpan",
      cancel_btn: "Batal",

      // Recap & Share
      recap_title: "Ringkasan Patungan",
      subtotal_item: "Subtotal Item",
      tax_short: "Pajak",
      service_short: "Servis",
      other_short: "Biaya Lain",
      discount_short: "Diskon",
      total_bill: "Total Tagihan",
      split_status_complete: "100% terbagi rata",
      split_status_partial: "{{count}} item belum dibagi",
      settlement_title: "Siapa Transfer ke Siapa",
      settlement_pays: "bayar ke",
      settlement_empty: "Belum ada transfer yang perlu dilakukan.",
      transfer_to: "Transfer ke",
      share_image_btn: "Bagikan Gambar",
      sharing_image: "Menyiapkan gambar...",
      copy_wa_btn: "Salin Teks WhatsApp",
      copy_link_btn: "Salin Link",
      show_qr_btn: "Tampilkan QR",
      copied_wa: "Rekap WhatsApp disalin!",
      copied_link: "Link share disalin!",
      copied_payment: "Info transfer disalin!",
      copy_payment_btn: "Salin Info Transfer",
      copy_account_btn: "Salin",
      copied_short: "Disalin",
      copy_account_aria: "Salin nomor rekening",
      copied_account_toast: "No. rekening disalin ({{value}})",
      share_dialog_title: "Bagikan Rekap Krum",
      share_dialog_title_prefix: "Bagikan Rekap",
      share_dialog_title_suffix: "",
      share_dialog_desc: "Teman bisa scan QR atau buka link tanpa akun dan tanpa server.",
      share_dialog_close: "Tutup dialog",
      qr_generating: "Membuat QR code...",
      qr_error: "Gagal membuat QR code.",
      readonly_badge: "Link Share • Baca Saja",
      duplicate_edit_btn: "Duplikat & Edit",
      create_new_bill_btn: "Buat Bill Baru",
      readonly_promo_badge: "Gratis • Tanpa Akun • Privat",
      readonly_promo_title: "Mau split bill bareng teman?",
      readonly_promo_desc_prefix: "Gratis & tanpa akun bareng",
      readonly_promo_desc_suffix: "",
      readonly_promo_cta_prefix: "Cobain",
      readonly_promo_cta_suffix: "Gratis",
      readonly_promo_learn_prefix: "Lihat cara kerja",
      readonly_promo_learn_suffix: "",
      expand_hint: "Tap nama teman untuk lihat rincian item & pajak.",
      no_assigned_items: "Belum ada item.",
      share_link_label: "Link Share",
      share_watermark: "Dibuat dengan krum",
      share_watermark_prefix: "Dibuat dengan",
      share_watermark_suffix: "",

      // Canvas
      arrange_btn: "Rapikan",
      settle_btn: "Selesaikan",
      canvas_hint: "Tarik item ke teman untuk sambung, atau tap item untuk bagi cepat",
      canvas_release_clear: "Lepas untuk putus semua koneksi item ini",
      clear_links_btn: "Putus Semua",
      zoom_in: "Perbesar",
      zoom_out: "Perkecil",
      zoom_reset: "Reset tampilan",
      canvas_aria: "Kanvas interaktif pembagian tagihan Krum",
      close_dock_aria: "Tutup panel bagi cepat",

      // Workspace layout & misc
      mode_split: "Split",
      mode_canvas: "Kanvas",
      mode_manage: "Kelola",
      fit_view: "Paskan Layar",
      split_unassigned_btn: "Bagi Sisa",
      settled_paid: "Lunas",
      mark_settled: "Tandai lunas",
      recap_meta_counts: "{{people}} teman · {{items}} menu",
      bill_placeholder_short: "Nama tempat...",
      clear_bill_name_aria: "Hapus nama tempat",
      switch_bill_aria: "Pilih bill lain",
      spotlight_clear: "Klik lagi atau area kosong untuk batal sorot",
      preset_pb1: "PB1 10%",
      preset_ppn: "PPN 11%",
      preset_svc_5: "5%",
      preset_svc_7: "7%",
      charges_summary_zero: "Belum ada tambahan",
      scan_compact_btn: "Scan",

      // Mobile nav
      mob_canvas: "Kanvas",
      mob_manage: "Kelola Bill",

      // Presets & titles
      presets_title: "Preset Grup",
      presets_save_toggle: "Simpan Grup",
      presets_empty: "Simpan teman di bill ini supaya lain kali cukup 1 tap.",
      presets_name_placeholder: "Nama grup (mis. Geng Kantor)",
      presets_save_btn: "Simpan",
      presets_saved_toast: "Preset \"{{name}}\" disimpan!",
      presets_applied_replace_toast: "Preset \"{{name}}\" dipakai ({{count}} teman)",
      presets_applied_merge_toast: "+{{count}} teman dari \"{{name}}\" ditambahkan",
      presets_already_present_toast: "Semua teman di \"{{name}}\" sudah ada di bill ini",
      presets_delete_aria: "Hapus preset grup",
      choose_title: "Gelar Seru",
      title_auto: "✨ Otomatis (sesuai bill)",

      // Badges
      badge_sultan: "Si Sultan",
      badge_hemat: "Si Paling Hemat",
      badge_beban: "Beban Tim",
      badge_balance: "Balance Abis",
      badge_donatur: "Bos Talangan",
      badge_kafein: "Tim Ngopi",
      badge_maruk: "Si Paling Lapar",
      badge_sosialita: "Tim Patungan",
      badge_solo: "Main Solo",
      badge_nyemil: "Tim Ngemil",
      badge_ultah: "Yang Ultah",
      badge_sopir: "Sopir Geng",
      badge_fotografer: "Tukang Foto",
      badge_gajian: "Baru Gajian",
      badge_tanggaltua: "Tanggal Tua",
      badge_pedas: "Pecinta Pedas",
      badge_boba: "Anak Boba",
      badge_mainchar: "Main Character",
      loading_label: "Menyiapkan meja...",
    },
  },
  en: {
    translation: {
      brand_tagline: "split down to the last crumb",
      dict_word: "/krum/",
      dict_pos: "noun",
      dict_meaning: "A tiny piece of a shared feast; splitting every rupiah fairly down to the last crumb.",

      // Landing
      landing_badge: "Free • Zero Accounts • Private",
      landing_title_prefix: "The calmest way to ",
      landing_title_serif: "split the tab together.",
      landing_desc:
        "Connect food items to friends on a silky physics tabletop, scan receipts with AI, and drop a crisp recap card straight into group chat. Everything stays local in your browser.",
      landing_cta: "Try Krum Free",
      landing_cta_prefix: "Try",
      landing_cta_suffix: "Free",
      landing_open_app: "Open App",
      landing_preview_caption: "Sample recap card ready for group chat",
      feat_1_title: "Drag or 1-Tap Split",
      feat_1_desc: "Draw physical curves to friends, or tap any item once to split across everyone.",
      feat_2_title: "Smart Receipt Scan",
      feat_2_desc: "BYOK Gemini AI tuned for combos, taxes, service charges, discounts, and rounding.",
      feat_3_title: "Zero Accounts & Local",
      feat_3_desc: "No sign-ups, no backend database. Save multiple hangout bills right on your device.",
      feat_4_title: "Share-Ready Recaps",
      feat_4_desc: "Playful spending badges, who-paid transfer notes, offline QR codes, images & WA text.",

      // Workspace chrome
      undo: "Undo",
      home_tooltip: "Home Page",
      settings_tooltip: "API Key Settings",
      settings_title: "Gemini API Key (BYOK)",
      settings_desc:
        "Your Google AI Studio API key stays locally in this browser and is sent directly to Google Gemini's official endpoint.",
      settings_placeholder: "Paste your Gemini API Key",
      settings_clear: "Clear Key",

      // Bill history
      new_bill: "New",
      new_bill_default: "New Hangout",
      bill_placeholder: "Place / bill name (e.g. Sunday Ramen)",
      bill_aria: "Bill or restaurant name",
      delete_bill_aria: "Delete this bill",
      confirm_clear_canvas: "Clear all items and friends on this bill?",
      clear_bill: "Clear",
      reset_confirm_short: "Sure?",

      // Tabs
      tab_items: "Items",
      tab_crew: "Crew",
      tab_recap: "Recap",

      // Scanner
      scan_title: "Scan Receipt",
      scan_subtitle: "Upload a receipt photo to extract items automatically",
      scan_missing_key: "Add your Google AI Studio API Key in Settings first.",
      scan_stage_1: "Preparing photo...",
      scan_stage_2: "Reading receipt...",
      scan_stage_3: "Extracting prices & tax...",
      scan_stage_4: "Checking totals...",
      scan_done: "{{count}} items added!",
      scan_error: "Could not read receipt. Make sure the photo is clear and try again.",
      scan_file_aria: "Choose receipt image file to scan",

      // Items tab
      add_item_title: "Add Item",
      split_all_items: "Split All Equally",
      item_name_placeholder: "Item name (e.g. Chicken Ramen)",
      item_name_aria: "Item name",
      item_qty_aria: "Item quantity",
      item_price_placeholder: "Price",
      item_price_aria: "Unit price",
      add_btn: "Add",
      items_list_title: "Items List",
      no_items_desc: "No items yet. Scan a receipt or add one above!",
      unassigned: "Unassigned",
      split_all: "Split All",
      split_count_label: "Split {{count}}",
      each_short: "ea",
      delete_item_aria: "Delete item",

      // Charges
      charges_title: "Tax, Service & Extras",
      tax_label: "Tax",
      service_label: "Service Charge",
      discount_label: "Discount",
      other_fees_label: "Other Fees",
      additions_total: "Net extras",

      // Crew tab
      payer_title: "Who Paid (Fronted Bill)",
      payer_label: "Select payer",
      payment_note_label: "Bank / E-Wallet / QRIS Note",
      payment_note_placeholder: "e.g. BCA 1234-5678-90 (Siti)",
      add_friend_title: "Add Friend",
      friend_name_placeholder: "Friend's name (e.g. Rina)",
      friend_name_aria: "Friend's name",
      choose_emoji: "Choose Avatar",
      choose_color: "Choose Color",
      crew_list_title: "Crew List",
      no_crew_desc: "No friends yet. Add your group above!",
      payer_chip: "Paid",
      delete_friend_aria: "Delete friend",
      edit_friend_aria: "Edit friend",
      save_btn: "Save",
      cancel_btn: "Cancel",

      // Recap & Share
      recap_title: "Split Summary",
      subtotal_item: "Item Subtotal",
      tax_short: "Tax",
      service_short: "Service",
      other_short: "Other Fees",
      discount_short: "Discount",
      total_bill: "Total Bill",
      split_status_complete: "100% assigned",
      split_status_partial: "{{count}} unassigned",
      settlement_title: "Who Pays Whom",
      settlement_pays: "pays",
      settlement_empty: "No transfers needed yet.",
      transfer_to: "Transfer to",
      share_image_btn: "Share Card Image",
      sharing_image: "Generating image...",
      copy_wa_btn: "Copy WhatsApp Text",
      copy_link_btn: "Copy Share Link",
      show_qr_btn: "Show QR Code",
      copied_wa: "WhatsApp recap copied!",
      copied_link: "Share link copied!",
      copied_payment: "Payment info copied!",
      copy_payment_btn: "Copy Payment Info",
      copy_account_btn: "Copy",
      copied_short: "Copied",
      copy_account_aria: "Copy account number",
      copied_account_toast: "Account copied ({{value}})",
      share_dialog_title: "Share Krum Recap",
      share_dialog_title_prefix: "Share",
      share_dialog_title_suffix: "Recap",
      share_dialog_desc: "Friends can scan the QR or open the link — no account or server needed.",
      share_dialog_close: "Close dialog",
      qr_generating: "Generating QR code...",
      qr_error: "Failed to generate QR code.",
      readonly_badge: "Shared Link • Read-Only",
      duplicate_edit_btn: "Duplicate & Edit",
      create_new_bill_btn: "Start New Bill",
      readonly_promo_badge: "Free • Zero Accounts • Private",
      readonly_promo_title: "Splitting a tab next?",
      readonly_promo_desc_prefix: "Free & no sign-up with",
      readonly_promo_desc_suffix: "",
      readonly_promo_cta_prefix: "Try",
      readonly_promo_cta_suffix: "Free",
      readonly_promo_learn_prefix: "See how",
      readonly_promo_learn_suffix: "works",
      expand_hint: "Tap a friend to expand their items and proportional fees.",
      no_assigned_items: "No items assigned yet.",
      share_link_label: "Share Link",
      share_watermark: "Made with krum",
      share_watermark_prefix: "Made with",
      share_watermark_suffix: "",

      // Canvas
      arrange_btn: "Arrange",
      settle_btn: "Settle Up",
      canvas_hint: "Drag an item onto a friend to link, or tap for quick split",
      canvas_release_clear: "Release to clear all links on this item",
      clear_links_btn: "Clear Links",
      zoom_in: "Zoom in",
      zoom_out: "Zoom out",
      zoom_reset: "Reset view",
      canvas_aria: "Interactive Krum split bill canvas",
      close_dock_aria: "Close quick assign panel",

      // Workspace layout & misc
      mode_split: "Split",
      mode_canvas: "Canvas",
      mode_manage: "Manage",
      fit_view: "Fit view",
      split_unassigned_btn: "Split Rest",
      settled_paid: "Paid",
      mark_settled: "Mark paid",
      recap_meta_counts: "{{people}} people · {{items}} menu items",
      bill_placeholder_short: "Place / bill name...",
      clear_bill_name_aria: "Clear place name",
      switch_bill_aria: "Switch bill",
      spotlight_clear: "Tap again or background to clear focus",
      preset_pb1: "PB1 10%",
      preset_ppn: "PPN 11%",
      preset_svc_5: "5%",
      preset_svc_7: "7%",
      charges_summary_zero: "No extras yet",
      scan_compact_btn: "Scan",

      // Mobile nav
      mob_canvas: "Canvas",
      mob_manage: "Manage Bill",

      // Presets & titles
      presets_title: "Squad Presets",
      presets_save_toggle: "Save Crew",
      presets_empty: "Save this crew once so you can load them in 1 tap next time.",
      presets_name_placeholder: "Squad name (e.g. Office Crew)",
      presets_save_btn: "Save",
      presets_saved_toast: "Saved \"{{name}}\" preset!",
      presets_applied_replace_toast: "Loaded \"{{name}}\" ({{count}} friends)",
      presets_applied_merge_toast: "Added +{{count}} friends from \"{{name}}\"",
      presets_already_present_toast: "Everyone in \"{{name}}\" is already in this bill",
      presets_delete_aria: "Delete squad preset",
      choose_title: "Fun Title",
      title_auto: "✨ Auto (based on bill)",

      // Badges
      badge_sultan: "Big Spender",
      badge_hemat: "Savvy Saver",
      badge_beban: "Free Rider",
      badge_balance: "Well Balanced",
      badge_donatur: "Tab Hero",
      badge_kafein: "Caffeine Crew",
      badge_maruk: "Feast Mode",
      badge_sosialita: "Sharing Crew",
      badge_solo: "Solo Orderer",
      badge_nyemil: "Snack Lover",
      badge_ultah: "Birthday Star",
      badge_sopir: "Trip Driver",
      badge_fotografer: "Photo Crew",
      badge_gajian: "Payday Rich",
      badge_tanggaltua: "Month-End Mode",
      badge_pedas: "Spice Lord",
      badge_boba: "Boba Addict",
      badge_mainchar: "Main Character",
      loading_label: "Setting the table...",
    },
  },
};

const initialLang = getInitialLanguage();

void i18n.use(initReactI18next).init({
  resources,
  lng: initialLang,
  fallbackLng: "id",
  interpolation: {
    escapeValue: false,
  },
});

if (typeof document !== "undefined") {
  document.documentElement.lang = initialLang;
}

export function setAppLanguage(lang: AppLanguage): void {
  void i18n.changeLanguage(lang);
  if (typeof document !== "undefined") {
    document.documentElement.lang = lang;
  }
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export default i18n;
