// ============================================================
// KONFIGURASI SUPABASE & APLIKASI (PORTAL TRAINING)
// Simpan di dalam folder: js/config.js
// ============================================================

window.APP_CONFIG = {
    SUPABASE_URL: 'https://ykuykplstjaktylznpdt.supabase.co',
    SUPABASE_ANON_KEY: 'sb_publishable_YNRekbH37H0YsLOXXdZodw_qxQQxvWY',
    DRAFT_PREFIX: 'jai_draft_'
  };
  
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    window.db = window.supabase.createClient(
      window.APP_CONFIG.SUPABASE_URL,
      window.APP_CONFIG.SUPABASE_ANON_KEY
    );
  } else {
    console.error('Library Supabase JS belum termuat. Periksa koneksi internet atau tag CDN Supabase.');
    window.db = null;
  }