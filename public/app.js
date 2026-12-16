/* KSP Sourcing EXIM — frontend (vanilla JS, no build step) */
'use strict';

const API = ''; // same origin
const LS_TOKEN = 'ksp_token';
const LS_LANG = 'ksp_lang';

const CATEGORIES = [
  { key: 'Garments & Textiles', en: 'Ready-made garments & textiles', bn: 'তৈরি পোশাক ও টেক্সটাইল' },
  { key: 'Jute & Eco Handicrafts', en: 'Jute & eco-friendly handicrafts', bn: 'পাট ও পরিবেশবান্ধব হস্তশিল্প' },
  { key: 'Leather & Footwear', en: 'Leather & footwear', bn: 'চামড়া ও জুতা' },
  { key: 'Agro & Processed Food', en: 'Agro & processed food', bn: 'কৃষি ও প্রক্রিয়াজাত খাদ্য' },
  { key: 'Frozen Fish & Seafood', en: 'Frozen fresh fish & seafood', bn: 'হিমায়িত মাছ ও সামুদ্রিক খাবার' },
  { key: 'Plastic & Ceramic', en: 'Plastic & ceramic goods', bn: 'প্লাস্টিক ও সিরামিক পণ্য' },
  { key: 'IT & Digital Services', en: 'IT & digital services', bn: 'আইটি ও ডিজিটাল সেবা' },
];
const CAT_ICON = { 'Garments & Textiles': '👕', 'Jute & Eco Handicrafts': '🌿', 'Leather & Footwear': '👞', 'Agro & Processed Food': '🌾', 'Frozen Fish & Seafood': '🐟', 'Plastic & Ceramic': '🏺', 'IT & Digital Services': '💻' };

const I18N = {
  en: {
    nav_market: 'Market', nav_post: 'Post a Listing', nav_myposts: 'My Posts',
    nav_calc: 'FOB/CIF Calculator', nav_docs: 'Documents', nav_policy: 'Policy', nav_support: 'Support',
    nav_owner: 'Owner control', nav_login: 'Log in', nav_signup: 'Sign up free', nav_logout: 'Log out',
    footer_tag: 'Bangladesh export marketplace. Bangladeshi sellers meet foreign buyers.',
    footer_note: 'Never share your card number, PIN or OTP with anyone. Payments are confirmed manually by the owner.',
    auth_name: 'Full name', auth_email: 'Email', auth_pass: 'Password', auth_role: 'I am a',
    role_seller: 'Seller', role_buyer: 'Buyer',
    auth_free: 'Account is free. No card number, PIN or OTP is ever asked for.',
    hero_title: 'Bangladesh export marketplace',
    hero_sub: 'Bangladeshi sellers meet foreign buyers. Post offers, chat, and video call — with the owner confirming every payment.',
    hero_cta_market: 'Browse the market', hero_cta_post: 'Post a listing — Free',
    cats_title: 'Browse by category',
    how_title: 'How it works', how_1: 'Create a free account as a seller or buyer.',
    how_2: 'Post an offer or a buy request for free. The owner approves it before it goes live.',
    how_3: 'Book a chat ($2 for 5 messages) or a video call ($5). Pay by bKash or Rocket — the owner confirms your payment.',
    how_4: 'Chat and video call in the deal room. No time limit on video calls.',
    price_title: 'Simple pricing', price_free: 'Free account', price_free_d: 'Sign up costs nothing.',
    price_post: 'Free post', price_post_d: 'One offer or buy request, free — live after owner approval.',
    price_chat: '$2 per 5 messages', price_chat_d: 'Text chat with a seller or buyer in a deal room. $2 buys 5 messages; buy another pack when they run out.',
    price_chat_per: 'per 5 messages',
    price_video: '$5 video call', price_video_d: 'Video call — no time limit. Talk as long as you want.',
    trust_title: 'Trade with confidence',
    trust_1: 'The owner approves every post before it goes live.',
    trust_2: 'Every payment is confirmed by the owner before chat or video opens.',
    trust_3: 'Never share a card number, PIN or OTP — we never ask for them.',
    trust_4: 'FOB/CIF calculator and export document checklist included.',
    market_title: 'Market', market_search: 'Search listings…', market_all: 'All categories',
    market_type_all: 'Offers & requests', market_type_offer: 'Offers', market_type_request: 'Buy requests',
    no_listings: 'No listings yet. Be the first to post one!',
    offer: 'Offer', request: 'Buy request', qty: 'Quantity', price: 'Price',
    book_chat: 'Book chat ($2 · 5 msgs)', book_video: 'Book video call ($5)', login_needed: 'Please log in first.',
    post_title: 'Post a listing', post_fee_note: 'Posting is free — your post stays “Waiting for approval” until the owner approves it.',
    f_type: 'Type', f_category: 'Category', f_title: 'Title', f_desc: 'Description',
    f_qty: 'Quantity', f_unit: 'Unit', f_price: 'Price', f_currency: 'Currency',
    submit_post: 'Submit listing', post_created: 'Listing submitted!',
    post_created_d: 'Your post is “Waiting for approval”. The owner will approve it and it will go live in the market.',
    chat_pack_note: '$2 buys 5 messages in this deal room.',
    msgs_left: 'Messages left', msgs_unlimited: 'Unlimited messages',
    buy_pack: 'Buy 5 more messages ($2)', pack_title: 'Message pack',
    pack_created_d: 'Pack requested! Pay $2 with the instructions below and send your transaction ID — the owner will confirm it and the room gets 5 more messages.',
    pack_used_up: 'You have used all 5 messages in this pack. Buy another $2 pack to send 5 more messages.',
    pack_pending: 'Pack payment submitted — waiting for owner confirmation.',
    pay_code: 'Payment code', pay_instructions: 'Payment instructions',
    myposts_title: 'My posts', status_waiting: 'Waiting for approval', status_live: 'Live', status_rejected: 'Rejected',
    no_myposts: 'You have no posts yet.',
    bookings_title: 'My bookings', no_bookings: 'No bookings yet.',
    meeting_code: 'Meeting code', pay_status: 'Payment status',
    st_waiting_payment: 'Waiting for payment', st_submitted: 'Payment submitted — waiting for owner confirmation', st_confirmed: 'Confirmed',
    txn_label: 'Transaction ID (bKash / Rocket)', txn_btn: 'Submit transaction ID', txn_done: 'Transaction ID submitted.',
    card_setup: 'Card payment: Owner is setting this up — please pay by bKash/Rocket for now.',
    deal_title: 'Deal room', deal_locked: 'Chat and video are locked until the owner confirms your payment. Pay first, then come back here.',
    deal_chat_ph: 'Type a message…', deal_send: 'Send', deal_start_video: 'Start video call', deal_stop_video: 'Stop video',
    deal_no_cam: 'Camera/microphone unavailable. You can still chat.',
    calc_title: 'FOB / CIF calculator', calc_sub: 'Work out an estimated FOB or CIF price for a shipment.',
    calc_cost: 'Product cost', calc_freight: 'Freight', calc_insurance: 'Insurance', calc_other: 'Other charges',
    calc_btn: 'Calculate', calc_fob: 'Estimated FOB', calc_cif: 'Estimated CIF',
    calc_disclaimer: 'This is a preliminary estimate only. Final shipment and customs terms must be verified — port charges, freight rates, HS code and country rules vary.',
    docs_title: 'Export document checklist', docs_sub: 'Tick off the documents you need for an export shipment.',
    docs_disclaimer: 'This is a guideline only. Final shipment and customs terms must be verified — port charges, freight rates, HS code and country rules vary.',
    policy_title: 'Policy', policy_privacy: 'Privacy', policy_privacy_d: 'Your account details are used only to run this marketplace — to show your listings, run bookings and contact you about them. We do not sell your data.',
    policy_refund: 'Refund policy', policy_refund_d: 'Fees are for the service — chat and video fees are non-refundable once the service is delivered. Posting is free. If payment is still pending, no service has been delivered yet.',
    policy_verify: 'Verification policy', policy_verify_d: 'The owner approves every post before it goes live, and confirms every payment before chat or video opens.',
    support_title: 'Support', support_none: 'Contact the owner through the platform — support contact will be published here once the owner adds it.',
    support_contact: 'Support contact',
    owner_title: 'Owner control', owner_only: 'Owner only — please log in with the owner account to see this page.',
    owner_pending: 'Pending posts', owner_bookings: 'Bookings', owner_settings: 'Fee & payment settings',
    owner_no_pending: 'No pending posts.', owner_no_bookings: 'No bookings yet.',
    approve: 'Approve', reject: 'Reject', confirm_pay: 'Confirm payment',
    owner_packs: 'Message packs awaiting confirmation', owner_no_packs: 'No message packs awaiting confirmation.',
    s_chat_fee: 'Chat fee — $2 per 5-message pack (cents)', s_video_fee: 'Video fee (cents)',
    s_bkash: 'bKash instructions', s_rocket: 'Rocket instructions', s_card: 'Card instructions', s_support: 'Support contact',
    save_settings: 'Save settings', settings_saved: 'Settings saved.',
    overview: 'Overview', ov_users: 'Users', ov_listings: 'Listings', ov_bookings: 'Bookings', ov_pending: 'Pending posts',
    err_generic: 'Something went wrong. Please try again.',
    loading: 'Loading…', back_market: 'Back to market',
  },
  bn: {
    nav_market: 'বাজার', nav_post: 'বিজ্ঞাপন দিন', nav_myposts: 'আমার পোস্ট',
    nav_calc: 'FOB/CIF ক্যালকুলেটর', nav_docs: 'ডকুমেন্ট', nav_policy: 'নীতিমালা', nav_support: 'সহায়তা',
    nav_owner: 'মালিকের নিয়ন্ত্রণ', nav_login: 'লগ ইন', nav_signup: 'ফ্রি সাইন আপ', nav_logout: 'লগ আউট',
    footer_tag: 'বাংলাদেশ এক্সপোর্ট মার্কেটপ্লেস। বাংলাদেশি বিক্রেতারা বিদেশি ক্রেতাদের সাথে মিলিত হন।',
    footer_note: 'কাউকে আপনার কার্ড নম্বর, পিন বা ওটিপি দেবেন না। প্রতিটি পেমেন্ট মালিক নিজে যাচাই করেন।',
    auth_name: 'পুরো নাম', auth_email: 'ইমেইল', auth_pass: 'পাসওয়ার্ড', auth_role: 'আমি একজন',
    role_seller: 'বিক্রেতা', role_buyer: 'ক্রেতা',
    auth_free: 'অ্যাকাউন্ট সম্পূর্ণ ফ্রি। কার্ড নম্বর, পিন বা ওটিপি কখনো চাওয়া হয় না।',
    hero_title: 'বাংলাদেশ এক্সপোর্ট মার্কেটপ্লেস',
    hero_sub: 'বাংলাদেশি বিক্রেতারা বিদেশি ক্রেতাদের সাথে মিলিত হন। অফার দিন, চ্যাট করুন, ভিডিও কল করুন — প্রতিটি পেমেন্ট মালিক যাচাই করেন।',
    hero_cta_market: 'বাজার দেখুন', hero_cta_post: 'বিজ্ঞাপন দিন — ফ্রি',
    cats_title: 'ক্যাটাগরি অনুযায়ী দেখুন',
    how_title: 'কীভাবে কাজ করে', how_1: 'বিক্রেতা বা ক্রেতা হিসেবে ফ্রি অ্যাকাউন্ট খুলুন।',
    how_2: 'বিনামূল্যে অফার বা কেনার অনুরোধ পোস্ট করুন। মালিক অনুমোদন দিলে তা লাইভ হবে।',
    how_3: 'চ্যাট ($২ — ৫ মেসেজ) বা ভিডিও কল ($৫) বুক করুন। বিকাশ বা রকেটে পেমেন্ট করুন — মালিক পেমেন্ট নিশ্চিত করবেন।',
    how_4: 'ডিল রুমে চ্যাট ও ভিডিও কল করুন। ভিডিও কলে কোনো সময়সীমা নেই।',
    price_title: 'সহজ মূল্য', price_free: 'ফ্রি অ্যাকাউন্ট', price_free_d: 'সাইন আপ সম্পূর্ণ বিনামূল্যে।',
    price_post: 'ফ্রি পোস্ট', price_post_d: 'একটি অফার বা কেনার অনুরোধ, বিনামূল্যে — মালিকের অনুমোদনের পর লাইভ।',
    price_chat: '$২ — ৫ মেসেজ', price_chat_d: 'ডিল রুমে বিক্রেতা বা ক্রেতার সাথে টেক্সট চ্যাট। $২-এ ৫টি মেসেজ; শেষ হলে আরেকটি প্যাক কিনুন।',
    price_chat_per: '৫ মেসেজের জন্য',
    price_video: '$৫ ভিডিও কল', price_video_d: 'ভিডিও কল — কোনো সময়সীমা নেই। যতক্ষণ খুশি কথা বলুন।',
    trust_title: 'নিশ্চিন্তে ব্যবসা করুন',
    trust_1: 'প্রতিটি পোস্ট লাইভ হওয়ার আগে মালিক অনুমোদন করেন।',
    trust_2: 'চ্যাট বা ভিডিও খোলার আগে প্রতিটি পেমেন্ট মালিক নিশ্চিত করেন।',
    trust_3: 'কার্ড নম্বর, পিন বা ওটিপি কখনো শেয়ার করবেন না — আমরা এগুলো চাই না।',
    trust_4: 'FOB/CIF ক্যালকুলেটর ও এক্সপোর্ট ডকুমেন্ট চেকলিস্ট রয়েছে।',
    market_title: 'বাজার', market_search: 'বিজ্ঞাপন খুঁজুন…', market_all: 'সব ক্যাটাগরি',
    market_type_all: 'অফার ও অনুরোধ', market_type_offer: 'অফার', market_type_request: 'কেনার অনুরোধ',
    no_listings: 'এখনো কোনো বিজ্ঞাপন নেই। প্রথম পোস্টটি আপনিই দিন!',
    offer: 'অফার', request: 'কেনার অনুরোধ', qty: 'পরিমাণ', price: 'মূল্য',
    book_chat: 'চ্যাট বুক করুন ($২ · ৫ মেসেজ)', book_video: 'ভিডিও কল বুক করুন ($৫)', login_needed: 'প্রথমে লগ ইন করুন।',
    post_title: 'বিজ্ঞাপন দিন', post_fee_note: 'পোস্ট করা সম্পূর্ণ ফ্রি — মালিক অনুমোদন না দেওয়া পর্যন্ত আপনার পোস্ট “অনুমোদনের অপেক্ষায়” থাকবে।',
    f_type: 'ধরন', f_category: 'ক্যাটাগরি', f_title: 'শিরোনাম', f_desc: 'বিবরণ',
    f_qty: 'পরিমাণ', f_unit: 'একক', f_price: 'মূল্য', f_currency: 'মুদ্রা',
    submit_post: 'বিজ্ঞাপন জমা দিন', post_created: 'বিজ্ঞাপন জমা হয়েছে!',
    post_created_d: 'আপনার পোস্ট “অনুমোদনের অপেক্ষায়” আছে। মালিক অনুমোদন দিলে এটি বাজারে লাইভ হবে।',
    chat_pack_note: '$২-এ এই ডিল রুমে ৫টি মেসেজ পাবেন।',
    msgs_left: 'মেসেজ বাকি আছে', msgs_unlimited: 'আনলিমিটেড মেসেজ',
    buy_pack: 'আরও ৫টি মেসেজ কিনুন ($২)', pack_title: 'মেসেজ প্যাক',
    pack_created_d: 'প্যাক চাওয়া হয়েছে! নিচের নির্দেশনা অনুযায়ী $২ পাঠিয়ে ট্রানজাকশন আইডি দিন — মালিক নিশ্চিত করলে রুমে আরও ৫টি মেসেজ পাবেন।',
    pack_used_up: 'এই প্যাকের ৫টি মেসেজ শেষ হয়ে গেছে। আরও ৫টি মেসেজ পাঠাতে আরেকটি $২ প্যাক কিনুন।',
    pack_pending: 'প্যাকের পেমেন্ট জমা হয়েছে — মালিকের নিশ্চিতকরণের অপেক্ষায়।',
    pay_code: 'পেমেন্ট কোড', pay_instructions: 'পেমেন্ট নির্দেশনা',
    myposts_title: 'আমার পোস্ট', status_waiting: 'অনুমোদনের অপেক্ষায়', status_live: 'লাইভ', status_rejected: 'বাতিল',
    no_myposts: 'আপনার কোনো পোস্ট নেই।',
    bookings_title: 'আমার বুকিং', no_bookings: 'এখনো কোনো বুকিং নেই।',
    meeting_code: 'মিটিং কোড', pay_status: 'পেমেন্টের অবস্থা',
    st_waiting_payment: 'পেমেন্টের অপেক্ষায়', st_submitted: 'পেমেন্ট জমা হয়েছে — মালিকের নিশ্চিতকরণের অপেক্ষায়', st_confirmed: 'নিশ্চিত',
    txn_label: 'ট্রানজাকশন আইডি (বিকাশ / রকেট)', txn_btn: 'ট্রানজাকশন আইডি জমা দিন', txn_done: 'ট্রানজাকশন আইডি জমা হয়েছে।',
    card_setup: 'কার্ড পেমেন্ট: মালিক এটি সেট আপ করছেন — আপাতত বিকাশ/রকেটে পেমেন্ট করুন।',
    deal_title: 'ডিল রুম', deal_locked: 'মালিক পেমেন্ট নিশ্চিত না করা পর্যন্ত চ্যাট ও ভিডিও বন্ধ থাকবে। প্রথমে পেমেন্ট করুন, তারপর এখানে ফিরে আসুন।',
    deal_chat_ph: 'বার্তা লিখুন…', deal_send: 'পাঠান', deal_start_video: 'ভিডিও কল শুরু করুন', deal_stop_video: 'ভিডিও বন্ধ করুন',
    deal_no_cam: 'ক্যামেরা/মাইক্রোফোন পাওয়া যায়নি। তবুও চ্যাট করতে পারবেন।',
    calc_title: 'FOB / CIF ক্যালকুলেটর', calc_sub: 'একটি শিপমেন্টের আনুমানিক FOB বা CIF মূল্য হিসাব করুন।',
    calc_cost: 'পণ্যের মূল্য', calc_freight: 'ভাড়া (ফ্রেইট)', calc_insurance: 'বীমা', calc_other: 'অন্যান্য খরচ',
    calc_btn: 'হিসাব করুন', calc_fob: 'আনুমানিক FOB', calc_cif: 'আনুমানিক CIF',
    calc_disclaimer: 'এটি শুধুমাত্র প্রাথমিক অনুমান। চূড়ান্ত শিপমেন্ট ও কাস্টমস শর্ত যাচাই করতে হবে — বন্দর চার্জ, ফ্রেইট রেট, HS কোড ও দেশের নিয়ম ভিন্ন হতে পারে।',
    docs_title: 'এক্সপোর্ট ডকুমেন্ট চেকলিস্ট', docs_sub: 'এক্সপোর্ট শিপমেন্টের জন্য প্রয়োজনীয় ডকুমেন্টগুলো টিক দিন।',
    docs_disclaimer: 'এটি শুধুমাত্র একটি নির্দেশিকা। চূড়ান্ত শিপমেন্ট ও কাস্টমস শর্ত যাচাই করতে হবে — বন্দর চার্জ, ফ্রেইট রেট, HS কোড ও দেশের নিয়ম ভিন্ন হতে পারে।',
    policy_title: 'নীতিমালা', policy_privacy: 'গোপনীয়তা', policy_privacy_d: 'আপনার অ্যাকাউন্টের তথ্য শুধু এই মার্কেটপ্লেস চালাতে ব্যবহার করা হয় — আপনার বিজ্ঞাপন দেখাতে, বুকিং পরিচালনা করতে ও এ বিষয়ে যোগাযোগ করতে। আমরা আপনার তথ্য বিক্রি করি না।',
    policy_refund: 'রিফান্ড নীতিমালা', policy_refund_d: 'ফি সেবার জন্য — চ্যাট ও ভিডিও ফি সেবা দেওয়ার পর ফেরতযোগ্য নয়। পোস্ট করা ফ্রি। পেমেন্ট এখনো অপেক্ষমাণ থাকলে কোনো সেবা দেওয়া হয়নি।',
    policy_verify: 'যাচাই নীতিমালা', policy_verify_d: 'মালিক প্রতিটি পোস্ট লাইভ হওয়ার আগে অনুমোদন করেন এবং চ্যাট বা ভিডিও খোলার আগে প্রতিটি পেমেন্ট নিশ্চিত করেন।',
    support_title: 'সহায়তা', support_none: 'প্ল্যাটফর্মের মাধ্যমে মালিকের সাথে যোগাযোগ করুন — মালিক যোগ করলে সহায়তার যোগাযোগ এখানে প্রকাশ করা হবে।',
    support_contact: 'সহায়তার যোগাযোগ',
    owner_title: 'মালিকের নিয়ন্ত্রণ', owner_only: 'শুধুমাত্র মালিকের জন্য — এই পৃষ্ঠা দেখতে মালিকের অ্যাকাউন্টে লগ ইন করুন।',
    owner_pending: 'অপেক্ষমাণ পোস্ট', owner_bookings: 'বুকিং', owner_settings: 'ফি ও পেমেন্ট সেটিংস',
    owner_no_pending: 'কোনো অপেক্ষমাণ পোস্ট নেই।', owner_no_bookings: 'এখনো কোনো বুকিং নেই।',
    approve: 'অনুমোদন', reject: 'বাতিল', confirm_pay: 'পেমেন্ট নিশ্চিত করুন',
    owner_packs: 'নিশ্চিতকরণের অপেক্ষায় থাকা মেসেজ প্যাক', owner_no_packs: 'নিশ্চিতকরণের অপেক্ষায় কোনো মেসেজ প্যাক নেই।',
    s_chat_fee: 'চ্যাট ফি — ৫ মেসেজের প্যাক প্রতি $২ (সেন্ট)', s_video_fee: 'ভিডিও ফি (সেন্ট)',
    s_bkash: 'বিকাশ নির্দেশনা', s_rocket: 'রকেট নির্দেশনা', s_card: 'কার্ড নির্দেশনা', s_support: 'সহায়তার যোগাযোগ',
    save_settings: 'সেটিংস সংরক্ষণ করুন', settings_saved: 'সেটিংস সংরক্ষিত হয়েছে।',
    overview: 'সারসংক্ষেপ', ov_users: 'ব্যবহারকারী', ov_listings: 'বিজ্ঞাপন', ov_bookings: 'বুকিং', ov_pending: 'অপেক্ষমাণ পোস্ট',
    err_generic: 'কিছু ভুল হয়েছে। আবার চেষ্টা করুন।',
    loading: 'লোড হচ্ছে…', back_market: 'বাজারে ফিরুন',
  },
};

let lang = localStorage.getItem(LS_LANG) || 'en';
if (!I18N[lang]) lang = 'en';
const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.en[k] || k;
const catName = (key) => { const c = CATEGORIES.find((x) => x.key === key); return c ? (lang === 'bn' ? c.bn : c.en) : key; };
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (cents) => '$' + (Number(cents || 0) / 100).toFixed(2);

let user = null;
let settings = null;
let currentRoute = null;
let roomTimers = [];
let pc = null, localStream = null;

function getToken() { return localStorage.getItem(LS_TOKEN); }
function setToken(tok) { if (tok) localStorage.setItem(LS_TOKEN, tok); else localStorage.removeItem(LS_TOKEN); }

async function api(path, opts = {}) {
  const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
  const tok = getToken();
  if (tok) headers.Authorization = 'Bearer ' + tok;
  const res = await fetch(API + path, { ...opts, headers });
  let data = null;
  try { data = await res.json(); } catch (e) { /* non-JSON */ }
  if (!res.ok) {
    const err = new Error((data && (data.error || data.message)) || t('err_generic'));
    err.status = res.status; err.data = data;
    throw err;
  }
  return data;
}

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add('hidden'), 3500);
}

function showMsg(title, bodyHtml) {
  document.getElementById('msgTitle').textContent = title;
  document.getElementById('msgBody').innerHTML = bodyHtml;
  document.getElementById('msgModal').classList.remove('hidden');
}
function hideMsg() { document.getElementById('msgModal').classList.add('hidden'); }

function payText(res) {
  // Backend returns separate bKash / Rocket instruction fields.
  const parts = [];
  if (res.bkash_instructions) parts.push(res.bkash_instructions);
  if (res.rocket_instructions) parts.push(res.rocket_instructions);
  if (res.payment_instructions) parts.push(res.payment_instructions);
  return parts.join('\n\n');
}

function payBoxHTML(instructions, code) {
  const card = settings && settings.card_instructions ? esc(settings.card_instructions) : null;
  return `<div class="pay-box"><h3>${esc(t('pay_instructions'))}</h3>` +
    (instructions ? `<pre>${esc(instructions)}</pre>` : '') +
    (code ? `<p><strong>${esc(t('pay_code'))}:</strong> <span class="mono">${esc(code)}</span></p>` : '') +
    `<p class="small">${card ? esc(card) : esc(t('card_setup'))}</p></div>`;
}

/* ---------- Auth ---------- */
async function refreshMe() {
  if (!getToken()) { user = null; updateHeader(); return; }
  try { user = (await api('/api/auth/me')).user || null; } catch (e) { user = null; setToken(null); }
  updateHeader();
}
function updateHeader() {
  const logged = !!user;
  document.getElementById('loginBtn').classList.toggle('hidden', logged);
  document.getElementById('signupBtn').classList.toggle('hidden', logged);
  document.getElementById('logoutBtn').classList.toggle('hidden', !logged);
  const chip = document.getElementById('userChip');
  chip.classList.toggle('hidden', !logged);
  if (logged) chip.textContent = user.name || user.email;
  document.getElementById('ownerBtn').classList.toggle('hidden', !(logged && user.is_owner));
}
let authMode = 'login';
function openAuth(mode) {
  authMode = mode || 'login';
  document.getElementById('authError').classList.add('hidden');
  syncAuthTabs();
  document.getElementById('authModal').classList.remove('hidden');
}
function syncAuthTabs() {
  const isSignup = authMode === 'signup';
  document.getElementById('tabLogin').classList.toggle('active', !isSignup);
  document.getElementById('tabSignup').classList.toggle('active', isSignup);
  document.getElementById('nameField').classList.toggle('hidden', !isSignup);
  document.getElementById('roleField').classList.toggle('hidden', !isSignup);
  document.getElementById('authTitle').textContent = isSignup ? t('nav_signup') : t('nav_login');
  document.getElementById('authSubmit').textContent = isSignup ? t('nav_signup') : t('nav_login');
  document.getElementById('authPass').autocomplete = isSignup ? 'new-password' : 'current-password';
}
async function doLogout() { setToken(null); user = null; updateHeader(); toast(t('nav_logout')); route(); }

/* ---------- Language ---------- */
function applyLang() {
  document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
  document.getElementById('langToggle').textContent = lang === 'bn' ? 'English' : 'বাংলা';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('option[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  syncAuthTabs();
  route(); // re-render current view in the new language
}

/* ---------- Views ---------- */
const app = document.getElementById('app');

function stopRoom() {
  roomTimers.forEach(clearInterval); roomTimers = [];
  if (pc) { try { pc.close(); } catch (e) {} pc = null; }
  if (localStream) { localStream.getTracks().forEach((tr) => tr.stop()); localStream = null; }
}

function viewHome() {
  const cats = CATEGORIES.map((c) =>
    `<div class="card cat-card" data-cat="${c.key}"><div class="cat-icon">${CAT_ICON[c.key] || '📦'}</div><h3>${esc(lang === 'bn' ? c.bn : c.en)}</h3></div>`).join('');
  app.innerHTML = `
  <section class="hero"><h1>${esc(t('hero_title'))}</h1><p>${esc(t('hero_sub'))}</p>
    <a class="btn btn-primary" href="#/market">${esc(t('hero_cta_market'))}</a>
    <a class="btn" href="#/post">${esc(t('hero_cta_post'))}</a></section>
  <section class="section"><h2>${esc(t('cats_title'))}</h2><div class="grid grid-4">${cats}</div></section>
  <section class="section"><h2>${esc(t('how_title'))}</h2><div class="steps">
    <div class="step"><div class="step-num">1</div><p>${esc(t('how_1'))}</p></div>
    <div class="step"><div class="step-num">2</div><p>${esc(t('how_2'))}</p></div>
    <div class="step"><div class="step-num">3</div><p>${esc(t('how_3'))}</p></div>
    <div class="step"><div class="step-num">4</div><p>${esc(t('how_4'))}</p></div>
  </div></section>
  <section class="section"><h2>${esc(t('price_title'))}</h2><div class="grid grid-4">
    <div class="card price-card"><div class="price">${esc(t('price_free'))}</div><p>${esc(t('price_free_d'))}</p></div>
    <div class="card price-card"><div class="price">${esc(t('price_post'))}</div><p>${esc(t('price_post_d'))}</p></div>
    <div class="card price-card"><div class="price">$2 <small>/ ${esc(t('price_chat_per'))}</small></div><p>${esc(t('price_chat_d'))}</p></div>
    <div class="card price-card"><div class="price">$5 <small>/ video</small></div><p>${esc(t('price_video_d'))}</p></div>
  </div></section>
  <section class="section"><h2>${esc(t('trust_title'))}</h2><div class="card">
    <p>✓ ${esc(t('trust_1'))}</p><p>✓ ${esc(t('trust_2'))}</p><p>✓ ${esc(t('trust_3'))}</p><p>✓ ${esc(t('trust_4'))}</p>
  </div></section>`;
  app.querySelectorAll('.cat-card').forEach((el) => {
    el.addEventListener('click', () => { location.hash = '#/market?category=' + encodeURIComponent(el.dataset.cat); });
  });
}

function listingCard(l) {
  const typeBadge = l.type === 'request'
    ? `<span class="badge badge-request">${esc(t('request'))}</span>`
    : `<span class="badge badge-offer">${esc(t('offer'))}</span>`;
  return `<article class="card listing-card">
    <div class="listing-meta">${typeBadge}<span class="badge">${esc(catName(l.category))}</span></div>
    <h3>${esc(l.title)}</h3>
    <p class="muted">${esc(l.description || '')}</p>
    <p>${esc(t('qty'))}: ${esc(l.quantity || '—')} ${esc(l.unit || '')}</p>
    <p class="listing-price">${esc(l.price != null ? (l.currency || 'USD') + ' ' + l.price : '—')}</p>
    <div class="listing-actions">
      <button class="btn btn-sm" data-book="chat" data-id="${l.id}">${esc(t('book_chat'))}</button>
      <button class="btn btn-sm btn-primary" data-book="video" data-id="${l.id}">${esc(t('book_video'))}</button>
    </div></article>`;
}

async function viewMarket() {
  const params = new URLSearchParams((location.hash.split('?')[1] || ''));
  const q0 = params.get('q') || '', cat0 = params.get('category') || '', type0 = params.get('type') || '';
  app.innerHTML = `<h1>${esc(t('market_title'))}</h1>
  <div class="filters">
    <input id="fQ" type="search" placeholder="${esc(t('market_search'))}" value="${esc(q0)}">
    <select id="fCat"><option value="">${esc(t('market_all'))}</option>${CATEGORIES.map((c) => `<option value="${c.key}" ${c.key === cat0 ? 'selected' : ''}>${esc(lang === 'bn' ? c.bn : c.en)}</option>`).join('')}</select>
    <select id="fType">
      <option value="">${esc(t('market_type_all'))}</option>
      <option value="offer" ${type0 === 'offer' ? 'selected' : ''}>${esc(t('market_type_offer'))}</option>
      <option value="request" ${type0 === 'request' ? 'selected' : ''}>${esc(t('market_type_request'))}</option>
    </select>
  </div>
  <div id="marketResults"><p class="muted">${esc(t('loading'))}</p></div>
  <p><a href="#/post">${esc(t('hero_cta_post'))}</a></p>
  <div class="section"><h2>${esc(t('bookings_title'))}</h2><div id="myBookings"></div></div>`;
  const load = async () => {
    const q = document.getElementById('fQ').value.trim();
    const cat = document.getElementById('fCat').value;
    const type = document.getElementById('fType').value;
    const box = document.getElementById('marketResults');
    try {
      const qs = new URLSearchParams();
      if (q) qs.set('q', q); if (cat) qs.set('category', cat); if (type) qs.set('type', type);
      const list = await api('/api/listings?' + qs.toString());
      const items = Array.isArray(list) ? list : (list.listings || []);
      box.innerHTML = items.length
        ? `<div class="grid">${items.map(listingCard).join('')}</div>`
        : `<div class="empty">${esc(t('no_listings'))}</div>`;
      bindBookingButtons(box);
    } catch (e) { box.innerHTML = `<p class="error">${esc(e.message)}</p>`; }
  };
  ['fQ', 'fCat', 'fType'].forEach((id) => {
    document.getElementById(id).addEventListener('input', () => { clearTimeout(load._t); load._t = setTimeout(load, 300); });
    document.getElementById(id).addEventListener('change', load);
  });
  load();
  if (user) {
    try {
      const b = await api('/api/bookings/mine');
      const items = Array.isArray(b) ? b : (b.bookings || []);
      document.getElementById('myBookings').innerHTML = items.length ? items.map(bookingCard).join('') : `<p class="muted">${esc(t('no_bookings'))}</p>`;
      bindTxnButtons(document.getElementById('myBookings'));
    } catch (e) { document.getElementById('myBookings').innerHTML = `<p class="error">${esc(e.message)}</p>`; }
  } else {
    document.getElementById('myBookings').innerHTML = `<p class="muted">${esc(t('login_needed'))}</p>`;
  }
}

function bookingStatusBadge(b) {
  const s = b.payment_status || b.status || '';
  if (s === 'confirmed') return `<span class="badge badge-confirmed">${esc(t('st_confirmed'))}</span>`;
  if (s === 'submitted' || s === 'payment_submitted') return `<span class="badge badge-submitted">${esc(t('st_submitted'))}</span>`;
  if (s === 'declined' || s === 'rejected') return `<span class="badge badge-rejected">${esc(t('status_rejected'))}</span>`;
  return `<span class="badge badge-waiting">${esc(t('st_waiting_payment'))}</span>`;
}
function bookingCard(b) {
  const code = b.meeting_code || b.code || '';
  const confirmed = (b.payment_status || b.status) === 'confirmed';
  return `<article class="card">
    <div class="listing-meta"><span class="badge">${esc(b.kind || '')}</span>${bookingStatusBadge(b)}
    <span class="muted small">${esc(b.listing_title || '')}</span></div>
    <p><strong>${esc(t('meeting_code'))}:</strong> <span class="mono">${esc(code)}</span> · ${esc(t('price'))}: ${esc(money(b.fee_cents))}</p>
    ${b.kind === 'chat' && b.messages_remaining != null ? `<p class="muted small">${esc(t('msgs_left'))}: <strong>${esc(b.messages_remaining)}</strong></p>` : ''}
    ${code ? `<p><a class="btn btn-sm" href="#/deal/${encodeURIComponent(code)}">${esc(t('deal_title'))}</a></p>` : ''}
    ${!confirmed ? `<div class="field"><label>${esc(t('txn_label'))}</label>
      <div class="chat-form"><input type="text" data-txn="${b.id}" placeholder="TrxID"><button class="btn btn-sm btn-primary" data-txn-btn="${b.id}">${esc(t('txn_btn'))}</button></div></div>` : ''}
  </article>`;
}
function bindTxnButtons(root) {
  root.querySelectorAll('[data-txn-btn]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.txnBtn;
      const input = root.querySelector(`[data-txn="${id}"]`);
      const trx = input ? input.value.trim() : '';
      if (!trx) { toast(t('txn_label')); return; }
      btn.disabled = true;
      try {
        await api(`/api/bookings/${id}/submit-payment`, { method: 'POST', body: JSON.stringify({ transaction_id: trx }) });
        toast(t('txn_done')); route();
      } catch (e) { toast(e.message); btn.disabled = false; }
    });
  });
}

async function bookListing(listingId, kind) {
  if (!user) { openAuth('login'); toast(t('login_needed')); return; }
  try {
    const b = await api('/api/bookings', { method: 'POST', body: JSON.stringify({ listing_id: listingId, kind }) });
    const booking = b.booking || b;
    const instr = payText(b);
    const code = booking.meeting_code || booking.code || '';
    showMsg(t('bookings_title'),
      `<p><strong>${esc(t('meeting_code'))}:</strong> <span class="mono">${esc(code)}</span></p>
       <p>${esc(t('price'))}: ${esc(money(booking.fee_cents))} · ${bookingStatusBadge(booking)}</p>
       ${booking.kind === 'chat' ? `<p class="muted">${esc(t('chat_pack_note'))}</p>` : ''}
       ${payBoxHTML(instr, code)}
       <div class="field"><label>${esc(t('txn_label'))}</label>
       <div class="chat-form"><input id="txnInput" type="text"><button class="btn btn-primary" id="txnSubmit">${esc(t('txn_btn'))}</button></div></div>
       ${code ? `<p><a class="btn" href="#/deal/${encodeURIComponent(code)}">${esc(t('deal_title'))}</a></p>` : ''}`);
    document.getElementById('txnSubmit').addEventListener('click', async () => {
      const trx = document.getElementById('txnInput').value.trim();
      if (!trx) return;
      try {
        await api(`/api/bookings/${booking.id}/submit-payment`, { method: 'POST', body: JSON.stringify({ transaction_id: trx }) });
        toast(t('txn_done')); hideMsg(); route();
      } catch (e) { toast(e.message); }
    });
  } catch (e) { toast(e.message); }
}
function bindBookingButtons(root) {
  root.querySelectorAll('[data-book]').forEach((btn) => {
    btn.addEventListener('click', () => bookListing(btn.dataset.id, btn.dataset.book));
  });
}

function viewPost() {
  if (!user) {
    app.innerHTML = `<h1>${esc(t('post_title'))}</h1><p>${esc(t('login_needed'))}</p><button class="btn btn-primary" id="postLogin">${esc(t('nav_login'))}</button>`;
    document.getElementById('postLogin').addEventListener('click', () => openAuth('login'));
    return;
  }
  app.innerHTML = `<h1>${esc(t('post_title'))}</h1>
  <p class="disclaimer"><strong>${esc(t('post_fee_note'))}</strong></p>
  <form id="postForm" class="card">
    <div class="form-row">
      <div class="field"><label for="pType">${esc(t('f_type'))}</label>
        <select id="pType"><option value="offer">${esc(t('offer'))}</option><option value="request">${esc(t('request'))}</option></select></div>
      <div class="field"><label for="pCat">${esc(t('f_category'))}</label>
        <select id="pCat">${CATEGORIES.map((c) => `<option value="${c.key}">${esc(lang === 'bn' ? c.bn : c.en)}</option>`).join('')}</select></div>
    </div>
    <div class="field"><label for="pTitle">${esc(t('f_title'))}</label><input id="pTitle" required maxlength="120"></div>
    <div class="field"><label for="pDesc">${esc(t('f_desc'))}</label><textarea id="pDesc" required></textarea></div>
    <div class="form-row">
      <div class="field"><label for="pQty">${esc(t('f_qty'))}</label><input id="pQty" type="number" min="0" step="any"></div>
      <div class="field"><label for="pUnit">${esc(t('f_unit'))}</label><input id="pUnit" placeholder="pcs / kg / container"></div>
      <div class="field"><label for="pPrice">${esc(t('f_price'))}</label><input id="pPrice" type="number" min="0" step="any"></div>
      <div class="field"><label for="pCurr">${esc(t('f_currency'))}</label>
        <select id="pCurr"><option>USD</option><option>BDT</option><option>EUR</option></select></div>
    </div>
    <p id="postError" class="error hidden"></p>
    <button class="btn btn-primary btn-block" type="submit">${esc(t('submit_post'))}</button>
  </form>
  <div id="postResult"></div>`;
  document.getElementById('postForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('postError');
    errEl.classList.add('hidden');
    const body = {
      type: document.getElementById('pType').value,
      category: document.getElementById('pCat').value,
      title: document.getElementById('pTitle').value.trim(),
      description: document.getElementById('pDesc').value.trim(),
      quantity: document.getElementById('pQty').value ? Number(document.getElementById('pQty').value) : null,
      unit: document.getElementById('pUnit').value.trim(),
      price: document.getElementById('pPrice').value ? Number(document.getElementById('pPrice').value) : null,
      currency: document.getElementById('pCurr').value,
    };
    try {
      const res = await api('/api/listings', { method: 'POST', body: JSON.stringify(body) });
      const listing = res.listing || res;
      document.getElementById('postResult').innerHTML =
        `<div class="card"><h2>${esc(t('post_created'))}</h2><p>${esc(t('post_created_d'))}</p>
         <p><span class="badge badge-waiting">${esc(t('status_waiting'))}</span> <strong>${esc(listing.title || '')}</strong></p></div>`;
      document.getElementById('postForm').reset();
      document.getElementById('postResult').scrollIntoView({ behavior: 'smooth' });
    } catch (e2) { errEl.textContent = e2.message; errEl.classList.remove('hidden'); }
  });
}

async function viewMyPosts() {
  if (!user) { app.innerHTML = `<h1>${esc(t('myposts_title'))}</h1><p>${esc(t('login_needed'))}</p>`; return; }
  app.innerHTML = `<h1>${esc(t('myposts_title'))}</h1><div id="mpList"><p class="muted">${esc(t('loading'))}</p></div>`;
  try {
    const res = await api('/api/listings/mine');
    const items = Array.isArray(res) ? res : (res.listings || []);
    const badge = (s) => s === 'approved' || s === 'live'
      ? `<span class="badge badge-live">${esc(t('status_live'))}</span>`
      : s === 'rejected' ? `<span class="badge badge-rejected">${esc(t('status_rejected'))}</span>`
      : `<span class="badge badge-waiting">${esc(t('status_waiting'))}</span>`;
    document.getElementById('mpList').innerHTML = items.length
      ? items.map((l) => `<article class="card"><div class="listing-meta">${badge(l.status)}<span class="badge">${esc(catName(l.category))}</span></div>
          <h3>${esc(l.title)}</h3><p class="muted">${esc(l.description || '')}</p>
          <p>${esc(t('qty'))}: ${esc(l.quantity || '—')} ${esc(l.unit || '')} · ${esc(t('price'))}: ${esc(l.price != null ? (l.currency || 'USD') + ' ' + l.price : '—')}</p></article>`).join('')
      : `<div class="empty">${esc(t('no_myposts'))}</div>`;
  } catch (e) { document.getElementById('mpList').innerHTML = `<p class="error">${esc(e.message)}</p>`; }
}

function viewCalculator() {
  app.innerHTML = `<h1>${esc(t('calc_title'))}</h1><p class="muted">${esc(t('calc_sub'))}</p>
  <div class="card"><form id="calcForm">
    <div class="form-row">
      <div class="field"><label for="cCost">${esc(t('calc_cost'))} (USD)</label><input id="cCost" type="number" min="0" step="any" required></div>
      <div class="field"><label for="cFreight">${esc(t('calc_freight'))} (USD)</label><input id="cFreight" type="number" min="0" step="any" value="0"></div>
    </div>
    <div class="form-row">
      <div class="field"><label for="cIns">${esc(t('calc_insurance'))} (USD)</label><input id="cIns" type="number" min="0" step="any" value="0"></div>
      <div class="field"><label for="cOther">${esc(t('calc_other'))} (USD)</label><input id="cOther" type="number" min="0" step="any" value="0"></div>
    </div>
    <button class="btn btn-primary" type="submit">${esc(t('calc_btn'))}</button>
  </form><div id="calcOut"></div></div>
  <p class="disclaimer">${esc(t('calc_disclaimer'))}</p>`;
  document.getElementById('calcForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const cost = Number(document.getElementById('cCost').value || 0);
    const freight = Number(document.getElementById('cFreight').value || 0);
    const ins = Number(document.getElementById('cIns').value || 0);
    const other = Number(document.getElementById('cOther').value || 0);
    const fob = cost + other;
    const cif = fob + freight + ins;
    document.getElementById('calcOut').innerHTML = `<div class="result-box">
      <p>${esc(t('calc_fob'))}: <span class="big">$${fob.toFixed(2)}</span></p>
      <p>${esc(t('calc_cif'))}: <span class="big">$${cif.toFixed(2)}</span></p>
      <p class="small muted">${esc(t('calc_disclaimer'))}</p></div>`;
  });
}

const DOCS = [
  ['Commercial invoice', 'বাণিজ্যিক চালান'], ['Packing list', 'প্যাকিং তালিকা'],
  ['Certificate of origin', 'উৎপত্তির সনদপত্র'], ['Bill of lading / Airway bill', 'বিল অব লেডিং / এয়ারওয়ে বিল'],
  ['Export license / ERC', 'রপ্তানি লাইসেন্স / ERC'], ['HS code classification', 'HS কোড শ্রেণিবিন্যাস'],
  ['Insurance certificate', 'বীমা সনদপত্র'], ['Inspection / quality certificate', 'পরিদর্শন / মানের সনদপত্র'],
  ['Bank documents (LC / TT)', 'ব্যাংক ডকুমেন্ট (LC / TT)'], ['Customs declaration', 'কাস্টমস ঘোষণা'],
];
function viewDocuments() {
  app.innerHTML = `<h1>${esc(t('docs_title'))}</h1><p class="muted">${esc(t('docs_sub'))}</p>
  <div class="card">${DOCS.map(([en, bn], i) => `<label class="check-row"><input type="checkbox" id="doc${i}"> <span>${esc(lang === 'bn' ? bn : en)}</span></label>`).join('')}</div>
  <p class="disclaimer">${esc(t('docs_disclaimer'))}</p>`;
}

function viewPolicy() {
  app.innerHTML = `<h1>${esc(t('policy_title'))}</h1>
  <div class="card"><h2>${esc(t('policy_privacy'))}</h2><p>${esc(t('policy_privacy_d'))}</p></div>
  <div class="card"><h2>${esc(t('policy_refund'))}</h2><p>${esc(t('policy_refund_d'))}</p></div>
  <div class="card"><h2>${esc(t('policy_verify'))}</h2><p>${esc(t('policy_verify_d'))}</p></div>`;
}

function viewSupport() {
  const contact = settings && settings.support_contact ? esc(settings.support_contact) : null;
  app.innerHTML = `<h1>${esc(t('support_title'))}</h1><div class="card">
    ${contact ? `<p><strong>${esc(t('support_contact'))}:</strong></p><p>${contact}</p>` : `<p>${esc(t('support_none'))}</p>`}
  </div>`;
}

/* ---------- Owner panel ---------- */
async function viewOwner() {
  if (!user || !user.is_owner) {
    app.innerHTML = `<h1>${esc(t('owner_title'))}</h1><div class="empty">${esc(t('owner_only'))}</div>`;
    return;
  }
  app.innerHTML = `<h1>${esc(t('owner_title'))}</h1><div id="ovBox"><p class="muted">${esc(t('loading'))}</p></div>
  <div class="section"><h2>${esc(t('owner_pending'))}</h2><div id="ovPending"></div></div>
  <div class="section"><h2>${esc(t('owner_bookings'))}</h2><div id="ovBookings"></div></div>
  <div class="section"><h2>${esc(t('owner_packs'))}</h2><div id="ovPacks"></div></div>
  <div class="section"><h2>${esc(t('owner_settings'))}</h2><div class="card"><form id="ovForm">
    <div class="form-row">
      <div class="field"><label for="sChat">${esc(t('s_chat_fee'))}</label><input id="sChat" type="number" min="0"></div>
      <div class="field"><label for="sVideo">${esc(t('s_video_fee'))}</label><input id="sVideo" type="number" min="0"></div>
    </div>
    <div class="field"><label for="sBkash">${esc(t('s_bkash'))}</label><textarea id="sBkash"></textarea></div>
    <div class="field"><label for="sRocket">${esc(t('s_rocket'))}</label><textarea id="sRocket"></textarea></div>
    <div class="field"><label for="sCard">${esc(t('s_card'))}</label><textarea id="sCard"></textarea></div>
    <div class="field"><label for="sSupport">${esc(t('s_support'))}</label><input id="sSupport" type="text"></div>
    <button class="btn btn-primary" type="submit">${esc(t('save_settings'))}</button>
  </form></div></div>`;
  try {
    const ov = await api('/api/admin/overview');
    const o = ov.overview || ov;
    const lc = o.listings || {};
    const bc = o.bookings || {};
    const totalListings = typeof lc === 'number' ? lc : ((lc.pending || 0) + (lc.approved || 0) + (lc.rejected || 0));
    const totalBookings = typeof bc === 'number' ? bc : ((bc.pending_payment || 0) + (bc.payment_submitted || 0) + (bc.confirmed || 0) + (bc.declined || 0));
    const pendingN = typeof lc === 'number' ? (o.pending ?? '—') : (lc.pending ?? '—');
    document.getElementById('ovBox').innerHTML = `<div class="grid grid-4">
      <div class="card"><div class="price">${esc(o.users ?? o.total_users ?? '—')}</div><p>${esc(t('ov_users'))}</p></div>
      <div class="card"><div class="price">${esc(totalListings)}</div><p>${esc(t('ov_listings'))}</p></div>
      <div class="card"><div class="price">${esc(totalBookings)}</div><p>${esc(t('ov_bookings'))}</p></div>
      <div class="card"><div class="price">${esc(pendingN)}</div><p>${esc(t('ov_pending'))}</p></div>
    </div>`;
  } catch (e) { document.getElementById('ovBox').innerHTML = `<p class="error">${esc(e.message)}</p>`; }

  // Pending posts: use admin overview payload if it carries them, else fall back to mine? Use admin bookings + try listings mine is not admin.
  try {
    const res = await api('/api/admin/overview');
    const pending = res.pending_listings || res.pending_listings_list || res.pending || [];
    const box = document.getElementById('ovPending');
    if (!Array.isArray(pending) || !pending.length) {
      box.innerHTML = `<p class="muted">${esc(t('owner_no_pending'))}</p>`;
    } else {
      box.innerHTML = pending.map((l) => `<article class="card"><h3>${esc(l.title)}</h3>
        <p class="muted">${esc(l.description || '')} — ${esc(catName(l.category))}</p>
        <div class="listing-actions">
          <button class="btn btn-sm btn-primary" data-approve="${l.id}">${esc(t('approve'))}</button>
          <button class="btn btn-sm btn-danger" data-reject="${l.id}">${esc(t('reject'))}</button>
        </div></article>`).join('');
      box.querySelectorAll('[data-approve]').forEach((b) => b.addEventListener('click', async () => {
        await api(`/api/listings/${b.dataset.approve}/approve`, { method: 'POST' }); toast(t('approve')); route();
      }));
      box.querySelectorAll('[data-reject]').forEach((b) => b.addEventListener('click', async () => {
        await api(`/api/listings/${b.dataset.reject}/reject`, { method: 'POST' }); toast(t('reject')); route();
      }));
    }
  } catch (e) { document.getElementById('ovPending').innerHTML = `<p class="error">${esc(e.message)}</p>`; }

  try {
    const res = await api('/api/admin/bookings');
    const items = Array.isArray(res) ? res : (res.bookings || []);
    const box = document.getElementById('ovBookings');
    box.innerHTML = items.length ? `<div class="table-wrap"><table>
      <thead><tr><th>${esc(t('meeting_code'))}</th><th>${esc(t('pay_status'))}</th><th>${esc(t('price'))}</th><th></th></tr></thead>
      <tbody>${items.map((b) => `<tr><td class="mono">${esc(b.meeting_code || b.code || '')}</td>
        <td>${bookingStatusBadge(b)}</td><td>${esc(money(b.fee_cents))}</td>
        <td>${(b.payment_status || b.status) === 'payment_submitted' ? `<button class="btn btn-sm btn-primary" data-confirm="${b.id}">${esc(t('confirm_pay'))}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`
      : `<p class="muted">${esc(t('owner_no_bookings'))}</p>`;
    box.querySelectorAll('[data-confirm]').forEach((b) => b.addEventListener('click', async () => {
      await api(`/api/bookings/${b.dataset.confirm}/confirm-payment`, { method: 'POST' }); toast(t('st_confirmed')); route();
    }));
  } catch (e) { document.getElementById('ovBookings').innerHTML = `<p class="error">${esc(e.message)}</p>`; }

  try {
    const res = await api('/api/admin/overview');
    const items = res.packs_awaiting_confirmation || [];
    const box = document.getElementById('ovPacks');
    box.innerHTML = items.length ? items.map((p) => `<article class="card">
      <p><strong>${esc(t('pack_title'))} #${esc(p.id)}</strong> · ${esc(money(p.fee_cents))} · ${esc(t('st_submitted'))}</p>
      <p class="muted small">${esc(t('txn_label'))}: <span class="mono">${esc(p.transaction_id || '—')}</span></p>
      <div class="listing-actions">
        <button class="btn btn-sm btn-primary" data-pack-confirm="${p.id}">${esc(t('confirm_pay'))}</button>
        <button class="btn btn-sm btn-danger" data-pack-reject="${p.id}">${esc(t('reject'))}</button>
      </div></article>`).join('')
      : `<p class="muted">${esc(t('owner_no_packs'))}</p>`;
    box.querySelectorAll('[data-pack-confirm]').forEach((b) => b.addEventListener('click', async () => {
      await api(`/api/message-packs/${b.dataset.packConfirm}/confirm-payment`, { method: 'POST' }); toast(t('st_confirmed')); route();
    }));
    box.querySelectorAll('[data-pack-reject]').forEach((b) => b.addEventListener('click', async () => {
      await api(`/api/message-packs/${b.dataset.packReject}/decline`, { method: 'POST' }); toast(t('reject')); route();
    }));
  } catch (e) { document.getElementById('ovPacks').innerHTML = `<p class="error">${esc(e.message)}</p>`; }

  try {
    const s = await api('/api/admin/settings');
    const st = s.settings || s;
    document.getElementById('sChat').value = st.chat_fee_cents ?? '';
    document.getElementById('sVideo').value = st.video_fee_cents ?? '';
    document.getElementById('sBkash').value = st.bkash_instructions || '';
    document.getElementById('sRocket').value = st.rocket_instructions || '';
    document.getElementById('sCard').value = st.card_instructions || '';
    document.getElementById('sSupport').value = st.support_contact || '';
  } catch (e) { /* settings load failed; form stays editable */ }
  document.getElementById('ovForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      chat_fee_cents: Number(document.getElementById('sChat').value || 0),
      video_fee_cents: Number(document.getElementById('sVideo').value || 0),
      bkash_instructions: document.getElementById('sBkash').value,
      rocket_instructions: document.getElementById('sRocket').value,
      card_instructions: document.getElementById('sCard').value,
      support_contact: document.getElementById('sSupport').value,
    };
    try {
      await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(body) });
      toast(t('settings_saved'));
      settings = await api('/api/settings').catch(() => settings);
    } catch (err) { toast(err.message); }
  });
}

/* ---------- Deal room ---------- */
async function viewDeal(code) {
  app.innerHTML = `<h1>${esc(t('deal_title'))} — <span class="mono">${esc(code)}</span></h1>
  <div id="dealBox"><p class="muted">${esc(t('loading'))}</p></div>`;
  let booking = null, roomListing = null, roomPacks = [], roomPackPayment = null;
  try {
    const res = await api(`/api/bookings/${encodeURIComponent(code)}/room`);
    booking = res.booking || res;
    roomListing = res.listing || null;
    roomPacks = res.packs || [];
    roomPackPayment = res.pack_payment || null;
  } catch (e) {
    const locked = e.status === 403;
    document.getElementById('dealBox').innerHTML = locked
      ? `<div class="locked-note"><strong>${esc(t('deal_locked'))}</strong></div>
         <div class="video-grid">
           <div class="video-box"><video disabled></video><span class="vid-label">You</span></div>
           <div class="video-box"><video disabled></video><span class="vid-label">Peer</span></div>
         </div>
         <p><button class="btn btn-primary" disabled>${esc(t('deal_start_video'))}</button></p>
         <div class="chat-log" id="chatLog"></div>
         <form class="chat-form" onsubmit="return false">
           <input id="chatInput" type="text" placeholder="${esc(t('deal_chat_ph'))}" disabled>
           <button class="btn btn-primary" type="submit" disabled>${esc(t('deal_send'))}</button>
         </form>
         <p><a class="btn" href="#/market">${esc(t('back_market'))}</a></p>`
      : `<p class="error">${esc(e.message)}</p>`;
    return;
  }
  const confirmed = (booking.payment_status || booking.status) === 'confirmed';
  app.querySelector('#dealBox').innerHTML = `
    <p>${bookingStatusBadge(booking)} <span class="muted">${esc(booking.kind || '')} · ${esc((roomListing && roomListing.title) || booking.listing_title || '')}</span></p>
    <p id="msgsLine"></p>
    <div id="packArea"></div>
    ${confirmed ? '' : `<div class="locked-note"><strong>${esc(t('deal_locked'))}</strong></div>`}
    <div class="video-grid">
      <div class="video-box"><video id="localVideo" autoplay muted playsinline></video><span class="vid-label">You</span></div>
      <div class="video-box"><video id="remoteVideo" autoplay playsinline></video><span class="vid-label">Peer</span></div>
    </div>
    <p><button id="videoBtn" class="btn btn-primary" ${confirmed ? '' : 'disabled'}>${esc(t('deal_start_video'))}</button></p>
    <div class="chat-log" id="chatLog"></div>
    <form class="chat-form" id="chatForm">
      <input id="chatInput" type="text" placeholder="${esc(t('deal_chat_ph'))}" ${confirmed ? '' : 'disabled'}>
      <button class="btn btn-primary" type="submit" ${confirmed ? '' : 'disabled'}>${esc(t('deal_send'))}</button>
    </form>`;
  if (!confirmed) return;

  // --- Chat message packs ($2 = 5 messages, chat rooms only) ---
  let packs = roomPacks;
  let packPayment = roomPackPayment;
  let remaining = booking.messages_remaining; // null for video (unlimited)
  const isBuyer = user && booking.buyer_id === user.id;

  function msgsLineHTML() {
    if (booking.kind !== 'chat') return `<span class="badge">${esc(t('msgs_unlimited'))}</span>`;
    return `<span class="badge">${esc(t('msgs_left'))}: <strong>${esc(remaining ?? 0)}</strong> / 5</span>`;
  }
  function updateMsgsLine() {
    const el = document.getElementById('msgsLine');
    if (el) el.innerHTML = msgsLineHTML();
  }
  async function refreshRoomState() {
    try {
      const r = await api(`/api/bookings/${encodeURIComponent(code)}/room`);
      booking = r.booking || r;
      packs = r.packs || [];
      packPayment = r.pack_payment || null;
      remaining = booking.messages_remaining;
      updateMsgsLine(); renderPackArea();
    } catch (e) { /* non-fatal */ }
  }
  function bindPackTxn(packId) {
    const btn = document.getElementById('packTxnBtn');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      const trx = document.getElementById('packTxn').value.trim();
      if (!trx) return;
      try {
        await api(`/api/message-packs/${packId}/submit-payment`, { method: 'POST', body: JSON.stringify({ transaction_id: trx }) });
        toast(t('txn_done')); await refreshRoomState();
      } catch (e) { toast(e.message); }
    });
  }
  function renderPackArea() {
    const area = document.getElementById('packArea');
    if (!area) return;
    if (booking.kind !== 'chat' || !isBuyer) { area.innerHTML = ''; return; }
    const pendingPay = packs.find((p) => p.status === 'pending_payment');
    const submitted = packs.find((p) => p.status === 'payment_submitted');
    if (remaining > 0 && !pendingPay && !submitted) { area.innerHTML = ''; return; }
    if (submitted) {
      area.innerHTML = `<div class="card"><p>${esc(t('pack_pending'))}</p></div>`;
      return;
    }
    if (pendingPay) {
      const instr = packPayment ? payText(packPayment) : '';
      area.innerHTML = `<div class="card"><h3>${esc(t('pack_title'))}</h3><p>${esc(t('pack_created_d'))}</p>
        ${instr ? payBoxHTML(instr, booking.meeting_code) : ''}
        <div class="field"><label>${esc(t('txn_label'))}</label>
        <div class="chat-form"><input id="packTxn" type="text"><button class="btn btn-primary" id="packTxnBtn">${esc(t('txn_btn'))}</button></div></div></div>`;
      bindPackTxn(pendingPay.id);
      return;
    }
    // Pack used up and no pack in flight: offer to buy one.
    area.innerHTML = `<div class="card"><p><strong>${esc(t('pack_used_up'))}</strong></p>
      <button class="btn btn-primary" id="buyPackBtn">${esc(t('buy_pack'))}</button>
      <div id="packPayBox"></div></div>`;
    document.getElementById('buyPackBtn').addEventListener('click', async () => {
      try {
        const r = await api(`/api/bookings/${booking.id}/buy-pack`, { method: 'POST' });
        const pack = r.pack;
        document.getElementById('buyPackBtn').remove();
        document.getElementById('packPayBox').innerHTML = payBoxHTML(payText(r), booking.meeting_code) +
          `<div class="field"><label>${esc(t('txn_label'))}</label>
          <div class="chat-form"><input id="packTxn" type="text"><button class="btn btn-primary" id="packTxnBtn">${esc(t('txn_btn'))}</button></div></div>`;
        bindPackTxn(pack.id);
      } catch (e) { toast(e.message); }
    });
  }
  updateMsgsLine(); renderPackArea();
  roomTimers.push(setInterval(refreshRoomState, 10000));

  let lastMsgId = 0, lastSigId = 0;
  const logEl = document.getElementById('chatLog');
  const renderMsg = (m) => {
    const div = document.createElement('div');
    div.className = 'chat-msg';
    const who = m.sender_name || m.user_name || (user && m.sender_id === user.id ? 'You' : 'Partner');
    div.innerHTML = `<span class="who">${esc(who)}</span><span class="when">${esc(m.created_at || '')}</span><div>${esc(m.text || m.message || '')}</div>`;
    logEl.appendChild(div); logEl.scrollTop = logEl.scrollHeight;
  };
  const pollMsgs = async () => {
    try {
      const res = await api(`/api/bookings/${encodeURIComponent(code)}/messages?since=${lastMsgId}`);
      const items = Array.isArray(res) ? res : (res.messages || []);
      items.forEach((m) => { renderMsg(m); lastMsgId = Math.max(lastMsgId, m.id || 0); });
      if (res && res.messages_remaining != null && res.messages_remaining !== remaining) {
        remaining = res.messages_remaining; updateMsgsLine(); renderPackArea();
      }
    } catch (e) { /* polling failure is non-fatal */ }
  };
  const pollSignals = async () => {
    try {
      const res = await api(`/api/bookings/${encodeURIComponent(code)}/signals?since=${lastSigId}`);
      const items = Array.isArray(res) ? res : (res.signals || []);
      for (const s of items) {
        lastSigId = Math.max(lastSigId, s.id || 0);
        if (user && s.sender_id === user.id) continue; // ignore own signals
        await handleSignal(s);
      }
    } catch (e) { /* non-fatal */ }
  };
  await pollMsgs();
  roomTimers.push(setInterval(pollMsgs, 2000));
  roomTimers.push(setInterval(pollSignals, 2000));

  document.getElementById('chatForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('chatInput');
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    try { await api(`/api/bookings/${encodeURIComponent(code)}/messages`, { method: 'POST', body: JSON.stringify({ text }) }); pollMsgs(); }
    catch (err) {
      toast(err.message);
      if (err.data && err.data.pack_empty) { toast(t('pack_used_up')); await refreshRoomState(); }
    }
  });

  async function ensurePC() {
    if (pc) return pc;
    pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    pc.onicecandidate = (ev) => {
      if (ev.candidate) sendSignal('ice-candidate', ev.candidate);
    };
    pc.ontrack = (ev) => { document.getElementById('remoteVideo').srcObject = ev.streams[0]; };
    try {
      localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      document.getElementById('localVideo').srcObject = localStream;
      localStream.getTracks().forEach((tr) => pc.addTrack(tr, localStream));
    } catch (e) { toast(t('deal_no_cam')); }
    return pc;
  }
  async function sendSignal(type, data) {
    try { await api(`/api/bookings/${encodeURIComponent(code)}/signals`, { method: 'POST', body: JSON.stringify({ type, data }) }); }
    catch (e) { /* non-fatal */ }
  }
  async function handleSignal(s) {
    try {
      const data = typeof s.data === 'string' ? JSON.parse(s.data) : s.data;
      if (s.type === 'offer') {
        const p = await ensurePC();
        await p.setRemoteDescription(new RTCSessionDescription(data));
        const ans = await p.createAnswer();
        await p.setLocalDescription(ans);
        await sendSignal('answer', p.localDescription);
      } else if (s.type === 'answer') {
        if (pc) await pc.setRemoteDescription(new RTCSessionDescription(data));
      } else if (s.type === 'ice-candidate') {
        if (pc) await pc.addIceCandidate(new RTCIceCandidate(data));
      }
    } catch (e) { /* ignore malformed signal */ }
  }
  let videoOn = false;
  document.getElementById('videoBtn').addEventListener('click', async () => {
    const btn = document.getElementById('videoBtn');
    if (videoOn) {
      stopRoom(); videoOn = false;
      btn.textContent = t('deal_start_video');
      document.getElementById('localVideo').srcObject = null;
      document.getElementById('remoteVideo').srcObject = null;
      roomTimers.push(setInterval(pollMsgs, 2000));
      roomTimers.push(setInterval(pollSignals, 2000));
      return;
    }
    btn.disabled = true;
    try {
      const p = await ensurePC();
      const offer = await p.createOffer();
      await p.setLocalDescription(offer);
      await sendSignal('offer', p.localDescription);
      videoOn = true;
      btn.textContent = t('deal_stop_video');
    } catch (e) { toast(e.message); }
    btn.disabled = false;
  });
}

/* ---------- Router ---------- */
function route() {
  stopRoom();
  document.getElementById('mainNav').classList.remove('open');
  const raw = location.hash.replace(/^#\/?/, '');
  const [pathPart] = raw.split('?');
  const parts = pathPart.split('/').filter(Boolean);
  const page = parts[0] || '';
  currentRoute = page;
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === page));
  window.scrollTo(0, 0);
  if (page === 'market') viewMarket();
  else if (page === '') viewHome();
  else if (page === 'post') viewPost();
  else if (page === 'my-posts') viewMyPosts();
  else if (page === 'deal') viewDeal(parts[1] || '');
  else if (page === 'calculator') viewCalculator();
  else if (page === 'documents') viewDocuments();
  else if (page === 'policy') viewPolicy();
  else if (page === 'support') viewSupport();
  else if (page === 'owner') viewOwner();
  else viewHome();
}

/* ---------- Init ---------- */
async function init() {
  try { settings = await api('/api/settings'); } catch (e) { settings = null; }
  await refreshMe();
  document.getElementById('langToggle').addEventListener('click', () => {
    lang = lang === 'bn' ? 'en' : 'bn';
    localStorage.setItem(LS_LANG, lang);
    applyLang();
  });
  document.getElementById('navToggle').addEventListener('click', () => {
    document.getElementById('mainNav').classList.toggle('open');
  });
  document.getElementById('ownerBtn').addEventListener('click', () => { location.hash = '#/owner'; });
  document.getElementById('loginBtn').addEventListener('click', () => openAuth('login'));
  document.getElementById('signupBtn').addEventListener('click', () => openAuth('signup'));
  document.getElementById('logoutBtn').addEventListener('click', doLogout);
  document.getElementById('authClose').addEventListener('click', () => document.getElementById('authModal').classList.add('hidden'));
  document.getElementById('msgClose').addEventListener('click', hideMsg);
  document.getElementById('tabLogin').addEventListener('click', () => { authMode = 'login'; syncAuthTabs(); });
  document.getElementById('tabSignup').addEventListener('click', () => { authMode = 'signup'; syncAuthTabs(); });
  document.getElementById('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('authError');
    errEl.classList.add('hidden');
    const email = document.getElementById('authEmail').value.trim();
    const password = document.getElementById('authPass').value;
    try {
      let res;
      if (authMode === 'signup') {
        const name = document.getElementById('authName').value.trim();
        const role = document.getElementById('authRole').value;
        res = await api('/api/auth/signup', { method: 'POST', body: JSON.stringify({ name, email, password, role }) });
      } else {
        res = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      }
      setToken(res.token);
      user = res.user;
      document.getElementById('authModal').classList.add('hidden');
      updateHeader(); route();
    } catch (err) { errEl.textContent = err.message; errEl.classList.remove('hidden'); }
  });
  document.getElementById('authModal').addEventListener('click', (e) => {
    if (e.target.id === 'authModal') e.target.classList.add('hidden');
  });
  document.getElementById('msgModal').addEventListener('click', (e) => {
    if (e.target.id === 'msgModal') e.target.classList.add('hidden');
  });
  window.addEventListener('hashchange', route);
  // Default route: home when no hash, else route()
  if (!location.hash) { viewHome(); document.querySelectorAll('[data-nav]').forEach((a) => a.classList.remove('active')); }
  else route();
  applyLangStatic();
}
function applyLangStatic() {
  document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
  document.getElementById('langToggle').textContent = lang === 'bn' ? 'English' : 'বাংলা';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  syncAuthTabs();
}

init();
