/* KSP Sourcing EXIM — frontend (vanilla JS, no build step) */
'use strict';

const API = ''; // same origin
const LS_TOKEN = 'ksp_token';
const LS_LANG = 'ksp_lang';

const CATEGORIES = [
  { key: 'Garments & Textiles', en: 'Garments & Textiles', bn: 'পোশাক ও টেক্সটাইল', img: '/images/garments.jpg', blurbEn: 'T-shirts, shirts, knitwear and more', blurbBn: 'টি-শার্ট, শার্ট, নিটওয়্যার ও আরও অনেক কিছু' },
  { key: 'Jute & Eco Handicrafts', en: 'Jute & Eco Handicrafts', bn: 'পাট ও পরিবেশবান্ধব হস্তশিল্প', img: '/images/jute.jpg', blurbEn: 'Bags, baskets and eco fibre goods', blurbBn: 'ব্যাগ, ঝুড়ি ও পরিবেশবান্ধব পাটপণ্য' },
  { key: 'Leather & Footwear', en: 'Leather & Footwear', bn: 'চামড়া ও জুতা', img: '/images/leather.jpg', blurbEn: 'Shoes, bags and leather goods', blurbBn: 'জুতা, ব্যাগ ও চামড়াজাত পণ্য' },
  { key: 'Agro & Processed Food', en: 'Agro & Processed Food', bn: 'কৃষি ও প্রক্রিয়াজাত খাদ্য', img: '/images/agro.jpg', blurbEn: 'Rice, spices, tea and processed food', blurbBn: 'চাল, মসলা, চা ও প্রক্রিয়াজাত খাদ্য' },
  { key: 'Frozen Fish & Seafood', en: 'Frozen Fish & Seafood', bn: 'হিমায়িত মাছ ও সামুদ্রিক খাবার', img: '/images/seafood.jpg', blurbEn: 'Hilsa, prawns and frozen seafood', blurbBn: 'ইলিশ, চিংড়ি ও হিমায়িত সামুদ্রিক খাবার' },
  { key: 'Plastic & Ceramic', en: 'Plastic & Ceramic', bn: 'প্লাস্টিক ও সিরামিক পণ্য', img: '/images/ceramic.jpg', blurbEn: 'Tableware, containers and homeware', blurbBn: 'থালা-বাসন, কনটেইনার ও গৃহস্থালি পণ্য' },
  { key: 'IT & Digital Services', en: 'IT & Digital Services', bn: 'আইটি ও ডিজিটাল সেবা', img: '/images/it.jpg', blurbEn: 'Software, design and digital services', blurbBn: 'সফটওয়্যার, ডিজাইন ও ডিজিটাল সেবা' },
];
const CAT_IMG = {};
CATEGORIES.forEach((c) => { CAT_IMG[c.key] = c.img; });

// International dial codes — Bangladesh first, then alphabetical by name.
const COUNTRY_CODES = [
  { name: 'Bangladesh', code: '+880' },
  { name: 'Afghanistan', code: '+93' },
  { name: 'Albania', code: '+355' },
  { name: 'Algeria', code: '+213' },
  { name: 'Andorra', code: '+376' },
  { name: 'Angola', code: '+244' },
  { name: 'Argentina', code: '+54' },
  { name: 'Armenia', code: '+374' },
  { name: 'Australia', code: '+61' },
  { name: 'Austria', code: '+43' },
  { name: 'Azerbaijan', code: '+994' },
  { name: 'Bahrain', code: '+973' },
  { name: 'Barbados', code: '+1246' },
  { name: 'Belarus', code: '+375' },
  { name: 'Belgium', code: '+32' },
  { name: 'Belize', code: '+501' },
  { name: 'Benin', code: '+229' },
  { name: 'Bhutan', code: '+975' },
  { name: 'Bolivia', code: '+591' },
  { name: 'Bosnia and Herzegovina', code: '+387' },
  { name: 'Botswana', code: '+267' },
  { name: 'Brazil', code: '+55' },
  { name: 'Brunei', code: '+673' },
  { name: 'Bulgaria', code: '+359' },
  { name: 'Burkina Faso', code: '+226' },
  { name: 'Burundi', code: '+257' },
  { name: 'Cambodia', code: '+855' },
  { name: 'Cameroon', code: '+237' },
  { name: 'Canada', code: '+1' },
  { name: 'Chad', code: '+235' },
  { name: 'Chile', code: '+56' },
  { name: 'China', code: '+86' },
  { name: 'Colombia', code: '+57' },
  { name: 'Congo (DRC)', code: '+243' },
  { name: 'Congo (Republic)', code: '+242' },
  { name: 'Costa Rica', code: '+506' },
  { name: 'Croatia', code: '+385' },
  { name: 'Cuba', code: '+53' },
  { name: 'Cyprus', code: '+357' },
  { name: 'Czech Republic', code: '+420' },
  { name: 'Denmark', code: '+45' },
  { name: 'Djibouti', code: '+253' },
  { name: 'Dominican Republic', code: '+1809' },
  { name: 'Ecuador', code: '+593' },
  { name: 'Egypt', code: '+20' },
  { name: 'El Salvador', code: '+503' },
  { name: 'Estonia', code: '+372' },
  { name: 'Ethiopia', code: '+251' },
  { name: 'Fiji', code: '+679' },
  { name: 'Finland', code: '+358' },
  { name: 'France', code: '+33' },
  { name: 'Gabon', code: '+241' },
  { name: 'Gambia', code: '+220' },
  { name: 'Georgia', code: '+995' },
  { name: 'Germany', code: '+49' },
  { name: 'Ghana', code: '+233' },
  { name: 'Greece', code: '+30' },
  { name: 'Guatemala', code: '+502' },
  { name: 'Guinea', code: '+224' },
  { name: 'Guyana', code: '+592' },
  { name: 'Haiti', code: '+509' },
  { name: 'Honduras', code: '+504' },
  { name: 'Hong Kong', code: '+852' },
  { name: 'Hungary', code: '+36' },
  { name: 'Iceland', code: '+354' },
  { name: 'India', code: '+91' },
  { name: 'Indonesia', code: '+62' },
  { name: 'Iran', code: '+98' },
  { name: 'Iraq', code: '+964' },
  { name: 'Ireland', code: '+353' },
  { name: 'Israel', code: '+972' },
  { name: 'Italy', code: '+39' },
  { name: 'Ivory Coast', code: '+225' },
  { name: 'Jamaica', code: '+1876' },
  { name: 'Japan', code: '+81' },
  { name: 'Jordan', code: '+962' },
  { name: 'Kazakhstan', code: '+7' },
  { name: 'Kenya', code: '+254' },
  { name: 'Kuwait', code: '+965' },
  { name: 'Kyrgyzstan', code: '+996' },
  { name: 'Laos', code: '+856' },
  { name: 'Latvia', code: '+371' },
  { name: 'Lebanon', code: '+961' },
  { name: 'Lesotho', code: '+266' },
  { name: 'Liberia', code: '+231' },
  { name: 'Libya', code: '+218' },
  { name: 'Lithuania', code: '+370' },
  { name: 'Luxembourg', code: '+352' },
  { name: 'Macau', code: '+853' },
  { name: 'Madagascar', code: '+261' },
  { name: 'Malawi', code: '+265' },
  { name: 'Malaysia', code: '+60' },
  { name: 'Maldives', code: '+960' },
  { name: 'Mali', code: '+223' },
  { name: 'Malta', code: '+356' },
  { name: 'Mauritania', code: '+222' },
  { name: 'Mauritius', code: '+230' },
  { name: 'Mexico', code: '+52' },
  { name: 'Moldova', code: '+373' },
  { name: 'Mongolia', code: '+976' },
  { name: 'Montenegro', code: '+382' },
  { name: 'Morocco', code: '+212' },
  { name: 'Mozambique', code: '+258' },
  { name: 'Myanmar', code: '+95' },
  { name: 'Namibia', code: '+264' },
  { name: 'Nepal', code: '+977' },
  { name: 'Netherlands', code: '+31' },
  { name: 'New Zealand', code: '+64' },
  { name: 'Nicaragua', code: '+505' },
  { name: 'Niger', code: '+227' },
  { name: 'Nigeria', code: '+234' },
  { name: 'North Macedonia', code: '+389' },
  { name: 'Norway', code: '+47' },
  { name: 'Oman', code: '+968' },
  { name: 'Pakistan', code: '+92' },
  { name: 'Palestine', code: '+970' },
  { name: 'Panama', code: '+507' },
  { name: 'Papua New Guinea', code: '+675' },
  { name: 'Paraguay', code: '+595' },
  { name: 'Peru', code: '+51' },
  { name: 'Philippines', code: '+63' },
  { name: 'Poland', code: '+48' },
  { name: 'Portugal', code: '+351' },
  { name: 'Puerto Rico', code: '+1787' },
  { name: 'Qatar', code: '+974' },
  { name: 'Romania', code: '+40' },
  { name: 'Russia', code: '+7' },
  { name: 'Rwanda', code: '+250' },
  { name: 'Saudi Arabia', code: '+966' },
  { name: 'Senegal', code: '+221' },
  { name: 'Serbia', code: '+381' },
  { name: 'Seychelles', code: '+248' },
  { name: 'Sierra Leone', code: '+232' },
  { name: 'Singapore', code: '+65' },
  { name: 'Slovakia', code: '+421' },
  { name: 'Slovenia', code: '+386' },
  { name: 'Somalia', code: '+252' },
  { name: 'South Africa', code: '+27' },
  { name: 'South Korea', code: '+82' },
  { name: 'South Sudan', code: '+211' },
  { name: 'Spain', code: '+34' },
  { name: 'Sri Lanka', code: '+94' },
  { name: 'Sudan', code: '+249' },
  { name: 'Sweden', code: '+46' },
  { name: 'Switzerland', code: '+41' },
  { name: 'Syria', code: '+963' },
  { name: 'Taiwan', code: '+886' },
  { name: 'Tajikistan', code: '+992' },
  { name: 'Tanzania', code: '+255' },
  { name: 'Thailand', code: '+66' },
  { name: 'Togo', code: '+228' },
  { name: 'Trinidad and Tobago', code: '+1868' },
  { name: 'Tunisia', code: '+216' },
  { name: 'Turkey', code: '+90' },
  { name: 'Turkmenistan', code: '+993' },
  { name: 'Uganda', code: '+256' },
  { name: 'Ukraine', code: '+380' },
  { name: 'United Arab Emirates', code: '+971' },
  { name: 'United Kingdom', code: '+44' },
  { name: 'United States', code: '+1' },
  { name: 'Uruguay', code: '+598' },
  { name: 'Uzbekistan', code: '+998' },
  { name: 'Venezuela', code: '+58' },
  { name: 'Vietnam', code: '+84' },
  { name: 'Yemen', code: '+967' },
  { name: 'Zambia', code: '+260' },
  { name: 'Zimbabwe', code: '+263' },
];

const I18N = {
  en: {
    nav_home: 'Home', nav_market: 'Market', nav_post: 'Post', nav_book: 'Book', nav_deal: 'Chat and video', nav_deal_short: 'Chat',
    nav_myposts: 'My Posts',
    nav_calc: 'FOB/CIF Calculator', nav_docs: 'Documents', nav_policy: 'Policy', nav_support: 'Support',
    nav_owner: 'Owner control', nav_login: 'Sign in', nav_signup: 'Sign up free', nav_logout: 'Log out',
    footer_tag: 'Bangladesh export marketplace. Bangladeshi sellers meet foreign buyers.',
    footer_fee: 'Account free · Post free · Chat US$2.00 per 5 messages · Video call US$5.00 unlimited',
    footer_policy_btn: 'Privacy, refunds and support',
    footer_note: 'Never share your card number, PIN or OTP with anyone. Payments are confirmed manually by the owner.',
    auth_name: 'Full name', auth_email: 'Email', auth_pass: 'Password', auth_role: 'I am a',
    role_seller: 'Seller', role_buyer: 'Buyer',
    auth_free: 'Account is free. No card number, PIN or OTP is ever asked for.',
    hero_stamp: 'US$5.00 UNLIMITED VIDEO CALL',
    hero_title: 'Bangladesh makes it. The world buys it.',
    hero_sub: 'Bangladeshi sellers meet foreign buyers. Post offers, chat, and video call — with the owner confirming every payment.',
    hero_cta_sell: 'I want to sell', hero_cta_buy: 'I want to buy',
    hero_cta_market: 'Browse the market', hero_cta_post: 'Post a listing — Free',
    hero_caption: 'Chattogram port, Bangladesh.',
    cats_title: 'Seven export categories',
    cat_offers: 'offers',
    how_title: 'How it works', how_1: 'Create a free account as a seller or buyer.',
    how_2: 'Post an offer or a buy request for free. The owner approves it before it goes live.',
    how_3: 'Book a chat (US$2.00 for 5 messages) or a video call (US$5.00). Pay by bKash or Rocket — the owner confirms your payment, then the deal room opens.',
    pay_way_title: 'Pay your way', pay_ready: 'Ready', pay_card_note: 'Card payment — owner is setting this up.',
    price_title: 'Simple pricing',
    price_card_account: 'Account', price_card_post: 'Post', price_card_chat: 'Message / chat', price_card_video: 'Video call',
    price_chat_per: 'per 5 messages', price_video_per: 'unlimited',
    price_free: 'Free account', price_free_d: 'Sign up costs nothing.',
    price_post: 'Free post', price_post_d: 'One offer or buy request, free — live after owner approval.',
    price_chat: '$2 per 5 messages', price_chat_d: 'Text chat with a seller or buyer in a deal room. $2 buys 5 messages; buy another pack when they run out.',
    price_video: '$5 video call', price_video_d: 'Video call — no time limit. Talk as long as you want.',
    trust_title: 'Trade with confidence',
    trust_1: 'The owner approves every post before it goes live.',
    trust_2: 'Every payment is confirmed by the owner before chat or video opens.',
    trust_3: 'Never share a card number, PIN or OTP — we never ask for them.',
    trust_4: 'FOB/CIF calculator and export document checklist included.',
    market_title: 'Market', market_search: 'Search listings…', market_all: 'All categories',
    market_type_all: 'Offers & requests', market_type_offer: 'Offers', market_type_request: 'Buy requests',
    market_price_line: 'Chat US$2.00 per 5 messages · Video call US$5.00 unlimited',
    market_empty_title: 'The market opens with its first offer',
    market_empty_cta: 'Post the first offer',
    trade_note: 'Trade figures are a starting point, not a final cost.',
    listing_cta: 'Message or video call',
    no_listings: 'No listings yet. Be the first to post one!',
    offer: 'Offer', request: 'Buy request', qty: 'Quantity', price: 'Price',
    book_chat: 'Book chat ($2 · 5 msgs)', book_video: 'Book video call ($5)', login_needed: 'Please log in first.',
    book_title: 'Message or unlimited video call',
    book_chat_d: 'Text chat in a deal room', book_video_d: 'Video call, no time limit',
    book_submit: 'Book this with price',
    post_title: 'Post a listing', post_fee_note: 'Posting is free — your post stays “Waiting for approval” until the owner approves it.',
    post_free_price: 'Free', post_free_note: 'Posting costs nothing. The owner approves it before it goes live.',
    f_type: 'Type', f_category: 'Category', f_title: 'Title', f_desc: 'Description',
    f_qty: 'Quantity', f_unit: 'Unit', f_price: 'Price', f_currency: 'Currency',
    submit_post: 'Post for free', post_created: 'Listing submitted!',
    post_created_d: 'Your post is “Waiting for approval”. The owner will approve it and it will go live in the market.',
    chat_pack_note: '$2 buys 5 messages in this deal room.',
    msgs_left: 'Messages left', msgs_unlimited: 'Unlimited messages',
    buy_pack: 'Buy 5 more messages ($2)', pack_title: 'Message pack',
    pack_created_d: 'Pack requested! Pay $2 with the instructions below and send your transaction ID — the owner will confirm it and the room gets 5 more messages.',
    pack_used_up: 'You have used all your messages in this room. Buy another $2 pack to send 5 more messages.',
    pack_pending: 'Pack payment submitted — waiting for owner confirmation.',
    pay_code: 'Payment code', pay_instructions: 'Payment instructions',
    myposts_title: 'My posts', status_waiting: 'Waiting for approval', status_live: 'Live', status_rejected: 'Rejected',
    no_myposts: 'You have no posts yet.',
    bookings_title: 'My bookings', no_bookings: 'No bookings yet.',
    meeting_code: 'Meeting code', pay_status: 'Payment status',
    st_waiting_payment: 'Waiting for payment', st_submitted: 'Payment submitted — waiting for owner confirmation', st_confirmed: 'Confirmed',
    txn_label: 'Transaction ID (bKash / Rocket)', txn_btn: 'Send reference', txn_done: 'Transaction ID submitted.',
    card_setup: 'Card payment: Owner is setting this up — please pay by bKash/Rocket for now.',
    deal_title: 'Chat and video room', deal_locked: 'Chat and video are locked until the owner confirms your payment. Pay first, then come back here.',
    deal_code_hint: 'Enter your meeting code to open the room.',
    deal_open: 'Open room', deal_start_video: 'Start video call', deal_end: 'End call',
    deal_mute: 'Mute', deal_unmute: 'Unmute', deal_cam_off: 'Camera off', deal_cam_on: 'Camera on',
    deal_chat_ph: 'Type a message…', deal_send: 'Send',
    deal_no_cam: 'Camera/microphone unavailable. You can still chat.',
    calc_title: 'FOB / CIF calculator', calc_sub: 'Work out an estimated FOB or CIF price for a shipment.',
    calc_cost: 'Product cost', calc_freight: 'Freight', calc_insurance: 'Insurance', calc_other: 'Other charges',
    calc_btn: 'Calculate', calc_fob: 'Estimated FOB', calc_cif: 'Estimated CIF',
    calc_disclaimer: 'This is a preliminary estimate only. Final shipment and customs terms must be verified — port charges, freight rates, HS code and country rules vary.',
    docs_title: 'Export document checklist', docs_sub: 'Tick off the documents you need for an export shipment.',
    docs_disclaimer: 'This is a guideline only. Final shipment and customs terms must be verified — port charges, freight rates, HS code and country rules vary.',
    policy_title: 'Privacy, refunds and support',
    policy_how: 'How payment really works',
    policy_how_d: 'You pay by bKash or Rocket to the owner’s number. The owner confirms your payment, then your chat or video room opens. Card payment is being set up — for now, please pay by bKash or Rocket.',
    policy_privacy: 'Privacy', policy_privacy_d: 'Your account details are used only to run this marketplace — to show your listings, run bookings and contact you about them. We do not sell your data.',
    policy_refund: 'Refund policy', policy_refund_d: 'Fees are for the service — chat and video fees are non-refundable once the service is delivered. Posting is free. If payment is still pending, no service has been delivered yet.',
    policy_verify: 'Verification and contact rules', policy_verify_d: 'The owner approves every post before it goes live, and confirms every payment before chat or video opens.',
    policy_trade: 'Trade figures', policy_trade_d: 'Trade figures are a starting point, not a final cost. Final shipment and customs terms must be verified — port charges, freight rates, HS code and country rules vary.',
    policy_support: 'Support', policy_support_d: 'Contact the owner through the platform — support contact will be published here once the owner adds it.',
    support_title: 'Support', support_none: 'Contact the owner through the platform — support contact will be published here once the owner adds it.',
    support_contact: 'Support contact',
    owner_title: 'Owner control', owner_only: 'Owner only — please log in with the owner account to see this page.',
    owner_pending: 'Pending posts', owner_bookings: 'Bookings', owner_settings: 'Fee & payment settings',
    owner_no_pending: 'No pending posts.', owner_no_bookings: 'No bookings yet.',
    approve: 'Approve', reject: 'Reject', confirm_pay: 'Confirm payment',
    owner_packs: 'Message packs awaiting confirmation', owner_no_packs: 'No message packs awaiting confirmation.',
    owner_users: 'Users & verification', owner_manual_note: 'Verify a user manually when email or SMS verification is not set up yet.',
    owner_no_users: 'No users yet.', owner_verify_email: 'Verify email', owner_verify_phone: 'Verify phone',
    owner_user_verified: 'User verified.',
    s_chat_fee: 'Chat fee — $2 per 5-message pack (cents)', s_video_fee: 'Video fee (cents)',
    s_bkash: 'bKash instructions', s_rocket: 'Rocket instructions', s_card: 'Card instructions', s_support: 'Support contact',
    save_settings: 'Save settings', settings_saved: 'Settings saved.',
    overview: 'Overview', ov_waiting: 'Posts waiting', ov_live: 'Live in market', ov_pay_waiting: 'Payments waiting', ov_confirmed: 'Confirmed rooms',
    nav_profile: 'My profile', profile_title: 'My profile',
    profile_photo: 'Profile photo', profile_photo_hint: 'JPG, PNG, WebP or GIF. The photo is resized automatically.',
    profile_photo_change: 'Change photo', profile_photo_remove: 'Remove photo',
    pf_name: 'Name', pf_title: 'Title', pf_title_ph: 'e.g. Garments Exporter',
    pf_address: 'Address', pf_address_ph: 'City, Country',
    pf_company: 'Company', pf_about: 'About', pf_bio: 'Bio', pf_bio_ph: 'A few lines about you',
    pf_desc: 'Description', pf_desc_ph: 'About you or your business — what you sell or what you need',
    pf_phone: 'Phone number', pf_phone_ph: 'e.g. 1XXXXXXXXX',
    pf_phone_hint: 'With your country code, so buyers and sellers from any country can call you.',
    pf_country: 'Country', pf_phone_invalid: 'Enter a valid phone number with a country code (e.g. +880 1XXXXXXXXX).',
    profile_save: 'Save profile', profile_saved: 'Profile saved.',
    profile_view: 'View my public profile', profile_posts: 'Posts',
    profile_no_posts: 'No posts yet.', profile_not_found: 'Profile not found.',
    nav_profiles: 'Profiles',
    profiles_title: 'Profiles', profiles_sub: 'Buyers and sellers on KSP Sourcing EXIM.',
    profiles_search: 'Search by name, title or address…',
    profiles_all: 'Everyone', profiles_sellers: 'Sellers', profiles_buyers: 'Buyers',
    profiles_empty: 'No profiles yet.', profiles_view_all: 'View all profiles',
    verify_title: 'Verify your account',
    verify_sub: 'Verify your email and phone number to post listings and book chats or video calls. Browsing is free for everyone.',
    verify_email: 'Email', verify_phone: 'Phone number',
    verify_email_done: 'Email verified', verify_phone_done: 'Phone verified',
    verify_email_pending: 'Email not verified', verify_phone_pending: 'Phone not verified',
    verify_send_code: 'Send code', verify_resend: 'Send a new code',
    verify_code_ph: '6-digit code', verify_confirm: 'Verify',
    verify_email_sent: 'Code sent! Check your email.',
    verify_email_done_msg: 'Your email is verified.',
    verify_phone_done_msg: 'Your phone number is verified.',
    verify_setup_email: 'Email verification is being set up — the owner will switch it on soon.',
    verify_setup_phone: 'Phone verification is being set up — the owner will switch it on soon.',
    verify_phone_send: 'Send SMS code',
    verify_phone_hint: 'We will text a code to the phone number on your profile. Make sure it is correct first.',
    verify_phone_no_number: 'Add your phone number to your profile first, then verify it.',
    verify_not_verified: 'Please verify your email and phone number first — open My profile to verify.',
    badge_verified: 'Verified', badge_email: 'Email verified', badge_phone: 'Phone verified',
    err_generic: 'Something went wrong. Please try again.',
    loading: 'Loading…', back_market: 'Back to market',
  },
  bn: {
    nav_home: 'হোম', nav_market: 'বাজার', nav_post: 'পোস্ট', nav_book: 'বুক করুন', nav_deal: 'চ্যাট ও ভিডিও', nav_deal_short: 'চ্যাট',
    nav_myposts: 'আমার পোস্ট',
    nav_calc: 'FOB/CIF ক্যালকুলেটর', nav_docs: 'ডকুমেন্ট', nav_policy: 'নীতিমালা', nav_support: 'সহায়তা',
    nav_owner: 'মালিকের নিয়ন্ত্রণ', nav_login: 'সাইন ইন', nav_signup: 'ফ্রি সাইন আপ', nav_logout: 'লগ আউট',
    footer_tag: 'বাংলাদেশ এক্সপোর্ট মার্কেটপ্লেস। বাংলাদেশি বিক্রেতারা বিদেশি ক্রেতাদের সাথে মিলিত হন।',
    footer_fee: 'অ্যাকাউন্ট ফ্রি · পোস্ট ফ্রি · চ্যাট US$২.০০ — ৫ মেসেজ · ভিডিও কল US$৫.০০ আনলিমিটেড',
    footer_policy_btn: 'গোপনীয়তা, রিফান্ড ও সহায়তা',
    footer_note: 'কাউকে আপনার কার্ড নম্বর, পিন বা ওটিপি দেবেন না। প্রতিটি পেমেন্ট মালিক নিজে যাচাই করেন।',
    auth_name: 'পুরো নাম', auth_email: 'ইমেইল', auth_pass: 'পাসওয়ার্ড', auth_role: 'আমি একজন',
    role_seller: 'বিক্রেতা', role_buyer: 'ক্রেতা',
    auth_free: 'অ্যাকাউন্ট সম্পূর্ণ ফ্রি। কার্ড নম্বর, পিন বা ওটিপি কখনো চাওয়া হয় না।',
    hero_stamp: 'US$৫.০০ আনলিমিটেড ভিডিও কল',
    hero_title: 'বাংলাদেশ বানায়। বিশ্ব কেনে।',
    hero_sub: 'বাংলাদেশি বিক্রেতারা বিদেশি ক্রেতাদের সাথে মিলিত হন। অফার দিন, চ্যাট করুন, ভিডিও কল করুন — প্রতিটি পেমেন্ট মালিক যাচাই করেন।',
    hero_cta_sell: 'আমি বিক্রি করতে চাই', hero_cta_buy: 'আমি কিনতে চাই',
    hero_cta_market: 'বাজার দেখুন', hero_cta_post: 'বিজ্ঞাপন দিন — ফ্রি',
    hero_caption: 'চট্টগ্রাম বন্দর, বাংলাদেশ।',
    cats_title: 'সাতটি রপ্তানি ক্যাটাগরি',
    cat_offers: 'টি অফার',
    how_title: 'কীভাবে কাজ করে', how_1: 'বিক্রেতা বা ক্রেতা হিসেবে ফ্রি অ্যাকাউন্ট খুলুন।',
    how_2: 'বিনামূল্যে অফার বা কেনার অনুরোধ পোস্ট করুন। মালিক অনুমোদন দিলে তা লাইভ হবে।',
    how_3: 'চ্যাট (US$২.০০ — ৫ মেসেজ) বা ভিডিও কল (US$৫.০০) বুক করুন। বিকাশ বা রকেটে পেমেন্ট করুন — মালিক পেমেন্ট নিশ্চিত করলে ডিল রুম খুলবে।',
    pay_way_title: 'আপনার মতো করে পেমেন্ট করুন', pay_ready: 'প্রস্তুত', pay_card_note: 'কার্ড পেমেন্ট — মালিক এটি সেট আপ করছেন।',
    price_title: 'সহজ মূল্য',
    price_card_account: 'অ্যাকাউন্ট', price_card_post: 'পোস্ট', price_card_chat: 'মেসেজ / চ্যাট', price_card_video: 'ভিডিও কল',
    price_chat_per: '৫ মেসেজের জন্য', price_video_per: 'আনলিমিটেড',
    price_free: 'ফ্রি অ্যাকাউন্ট', price_free_d: 'সাইন আপ সম্পূর্ণ বিনামূল্যে।',
    price_post: 'ফ্রি পোস্ট', price_post_d: 'একটি অফার বা কেনার অনুরোধ, বিনামূল্যে — মালিকের অনুমোদনের পর লাইভ।',
    price_chat: '$২ — ৫ মেসেজ', price_chat_d: 'ডিল রুমে বিক্রেতা বা ক্রেতার সাথে টেক্সট চ্যাট। $২-এ ৫টি মেসেজ; শেষ হলে আরেকটি প্যাক কিনুন।',
    price_video: '$৫ ভিডিও কল', price_video_d: 'ভিডিও কল — কোনো সময়সীমা নেই। যতক্ষণ খুশি কথা বলুন।',
    trust_title: 'নিশ্চিন্তে ব্যবসা করুন',
    trust_1: 'প্রতিটি পোস্ট লাইভ হওয়ার আগে মালিক অনুমোদন করেন।',
    trust_2: 'চ্যাট বা ভিডিও খোলার আগে প্রতিটি পেমেন্ট মালিক নিশ্চিত করেন।',
    trust_3: 'কার্ড নম্বর, পিন বা ওটিপি কখনো শেয়ার করবেন না — আমরা এগুলো চাই না।',
    trust_4: 'FOB/CIF ক্যালকুলেটর ও এক্সপোর্ট ডকুমেন্ট চেকলিস্ট রয়েছে।',
    market_title: 'বাজার', market_search: 'বিজ্ঞাপন খুঁজুন…', market_all: 'সব ক্যাটাগরি',
    market_type_all: 'অফার ও অনুরোধ', market_type_offer: 'অফার', market_type_request: 'কেনার অনুরোধ',
    market_price_line: 'চ্যাট US$২.০০ — ৫ মেসেজ · ভিডিও কল US$৫.০০ আনলিমিটেড',
    market_empty_title: 'প্রথম অফার দিয়েই বাজার খুলবে',
    market_empty_cta: 'প্রথম অফারটি পোস্ট করুন',
    trade_note: 'বাণিজ্যের হিসাব শুধু শুরু করার জন্য, চূড়ান্ত খরচ নয়।',
    listing_cta: 'মেসেজ বা ভিডিও কল',
    no_listings: 'এখনো কোনো বিজ্ঞাপন নেই। প্রথম পোস্টটি আপনিই দিন!',
    offer: 'অফার', request: 'কেনার অনুরোধ', qty: 'পরিমাণ', price: 'মূল্য',
    book_chat: 'চ্যাট বুক করুন ($২ · ৫ মেসেজ)', book_video: 'ভিডিও কল বুক করুন ($৫)', login_needed: 'প্রথমে লগ ইন করুন।',
    book_title: 'মেসেজ বা আনলিমিটেড ভিডিও কল',
    book_chat_d: 'ডিল রুমে টেক্সট চ্যাট', book_video_d: 'ভিডিও কল, সময়সীমা নেই',
    book_submit: 'এই মূল্যে বুক করুন',
    post_title: 'বিজ্ঞাপন দিন', post_fee_note: 'পোস্ট করা সম্পূর্ণ ফ্রি — মালিক অনুমোদন না দেওয়া পর্যন্ত আপনার পোস্ট “অনুমোদনের অপেক্ষায়” থাকবে।',
    post_free_price: 'ফ্রি', post_free_note: 'পোস্ট করতে কোনো খরচ নেই। মালিক অনুমোদন দিলে তা লাইভ হবে।',
    f_type: 'ধরন', f_category: 'ক্যাটাগরি', f_title: 'শিরোনাম', f_desc: 'বিবরণ',
    f_qty: 'পরিমাণ', f_unit: 'একক', f_price: 'মূল্য', f_currency: 'মুদ্রা',
    submit_post: 'ফ্রিতে পোস্ট করুন', post_created: 'বিজ্ঞাপন জমা হয়েছে!',
    post_created_d: 'আপনার পোস্ট “অনুমোদনের অপেক্ষায়” আছে। মালিক অনুমোদন দিলে এটি বাজারে লাইভ হবে।',
    chat_pack_note: '$২-এ এই ডিল রুমে ৫টি মেসেজ পাবেন।',
    msgs_left: 'মেসেজ বাকি আছে', msgs_unlimited: 'আনলিমিটেড মেসেজ',
    buy_pack: 'আরও ৫টি মেসেজ কিনুন ($২)', pack_title: 'মেসেজ প্যাক',
    pack_created_d: 'প্যাক চাওয়া হয়েছে! নিচের নির্দেশনা অনুযায়ী $২ পাঠিয়ে ট্রানজাকশন আইডি দিন — মালিক নিশ্চিত করলে রুমে আরও ৫টি মেসেজ পাবেন।',
    pack_used_up: 'এই রুমের সব মেসেজ শেষ হয়ে গেছে। আরও ৫টি মেসেজ পাঠাতে আরেকটি $২ প্যাক কিনুন।',
    pack_pending: 'প্যাকের পেমেন্ট জমা হয়েছে — মালিকের নিশ্চিতকরণের অপেক্ষায়।',
    pay_code: 'পেমেন্ট কোড', pay_instructions: 'পেমেন্ট নির্দেশনা',
    myposts_title: 'আমার পোস্ট', status_waiting: 'অনুমোদনের অপেক্ষায়', status_live: 'লাইভ', status_rejected: 'বাতিল',
    no_myposts: 'আপনার কোনো পোস্ট নেই।',
    bookings_title: 'আমার বুকিং', no_bookings: 'এখনো কোনো বুকিং নেই।',
    meeting_code: 'মিটিং কোড', pay_status: 'পেমেন্টের অবস্থা',
    st_waiting_payment: 'পেমেন্টের অপেক্ষায়', st_submitted: 'পেমেন্ট জমা হয়েছে — মালিকের নিশ্চিতকরণের অপেক্ষায়', st_confirmed: 'নিশ্চিত',
    txn_label: 'ট্রানজাকশন আইডি (বিকাশ / রকেট)', txn_btn: 'রেফারেন্স পাঠান', txn_done: 'ট্রানজাকশন আইডি জমা হয়েছে।',
    card_setup: 'কার্ড পেমেন্ট: মালিক এটি সেট আপ করছেন — আপাতত বিকাশ/রকেটে পেমেন্ট করুন।',
    deal_title: 'চ্যাট ও ভিডিও রুম', deal_locked: 'মালিক পেমেন্ট নিশ্চিত না করা পর্যন্ত চ্যাট ও ভিডিও বন্ধ থাকবে। প্রথমে পেমেন্ট করুন, তারপর এখানে ফিরে আসুন।',
    deal_code_hint: 'রুম খুলতে আপনার মিটিং কোড লিখুন।',
    deal_open: 'রুম খুলুন', deal_start_video: 'ভিডিও কল শুরু করুন', deal_end: 'কল শেষ করুন',
    deal_mute: 'মিউট', deal_unmute: 'আনমিউট', deal_cam_off: 'ক্যামেরা বন্ধ', deal_cam_on: 'ক্যামেরা চালু',
    deal_chat_ph: 'বার্তা লিখুন…', deal_send: 'পাঠান',
    deal_no_cam: 'ক্যামেরা/মাইক্রোফোন পাওয়া যায়নি। তবুও চ্যাট করতে পারবেন।',
    calc_title: 'FOB / CIF ক্যালকুলেটর', calc_sub: 'একটি শিপমেন্টের আনুমানিক FOB বা CIF মূল্য হিসাব করুন।',
    calc_cost: 'পণ্যের মূল্য', calc_freight: 'ভাড়া (ফ্রেইট)', calc_insurance: 'বীমা', calc_other: 'অন্যান্য খরচ',
    calc_btn: 'হিসাব করুন', calc_fob: 'আনুমানিক FOB', calc_cif: 'আনুমানিক CIF',
    calc_disclaimer: 'এটি শুধুমাত্র প্রাথমিক অনুমান। চূড়ান্ত শিপমেন্ট ও কাস্টমস শর্ত যাচাই করতে হবে — বন্দর চার্জ, ফ্রেইট রেট, HS কোড ও দেশের নিয়ম ভিন্ন হতে পারে।',
    docs_title: 'এক্সপোর্ট ডকুমেন্ট চেকলিস্ট', docs_sub: 'এক্সপোর্ট শিপমেন্টের জন্য প্রয়োজনীয় ডকুমেন্টগুলো টিক দিন।',
    docs_disclaimer: 'এটি শুধুমাত্র একটি নির্দেশিকা। চূড়ান্ত শিপমেন্ট ও কাস্টমস শর্ত যাচাই করতে হবে — বন্দর চার্জ, ফ্রেইট রেট, HS কোড ও দেশের নিয়ম ভিন্ন হতে পারে।',
    policy_title: 'গোপনীয়তা, রিফান্ড ও সহায়তা',
    policy_how: 'পেমেন্ট আসলে কীভাবে কাজ করে',
    policy_how_d: 'আপনি বিকাশ বা রকেটে মালিকের নম্বরে পেমেন্ট করেন। মালিক পেমেন্ট নিশ্চিত করলে আপনার চ্যাট বা ভিডিও রুম খুলে যায়। কার্ড পেমেন্ট সেট আপ হচ্ছে — আপাতত বিকাশ বা রকেটে পেমেন্ট করুন।',
    policy_privacy: 'গোপনীয়তা', policy_privacy_d: 'আপনার অ্যাকাউন্টের তথ্য শুধু এই মার্কেটপ্লেস চালাতে ব্যবহার করা হয় — আপনার বিজ্ঞাপন দেখাতে, বুকিং পরিচালনা করতে ও এ বিষয়ে যোগাযোগ করতে। আমরা আপনার তথ্য বিক্রি করি না।',
    policy_refund: 'রিফান্ড নীতিমালা', policy_refund_d: 'ফি সেবার জন্য — চ্যাট ও ভিডিও ফি সেবা দেওয়ার পর ফেরতযোগ্য নয়। পোস্ট করা ফ্রি। পেমেন্ট এখনো অপেক্ষমাণ থাকলে কোনো সেবা দেওয়া হয়নি।',
    policy_verify: 'যাচাই ও যোগাযোগের নিয়ম', policy_verify_d: 'মালিক প্রতিটি পোস্ট লাইভ হওয়ার আগে অনুমোদন করেন এবং চ্যাট বা ভিডিও খোলার আগে প্রতিটি পেমেন্ট নিশ্চিত করেন।',
    policy_trade: 'বাণিজ্যের হিসাব', policy_trade_d: 'বাণিজ্যের হিসাব শুধু শুরু করার জন্য, চূড়ান্ত খরচ নয়। চূড়ান্ত শিপমেন্ট ও কাস্টমস শর্ত যাচাই করতে হবে — বন্দর চার্জ, ফ্রেইট রেট, HS কোড ও দেশের নিয়ম ভিন্ন হতে পারে।',
    policy_support: 'সহায়তা', policy_support_d: 'প্ল্যাটফর্মের মাধ্যমে মালিকের সাথে যোগাযোগ করুন — মালিক যোগ করলে সহায়তার যোগাযোগ এখানে প্রকাশ করা হবে।',
    support_title: 'সহায়তা', support_none: 'প্ল্যাটফর্মের মাধ্যমে মালিকের সাথে যোগাযোগ করুন — মালিক যোগ করলে সহায়তার যোগাযোগ এখানে প্রকাশ করা হবে।',
    support_contact: 'সহায়তার যোগাযোগ',
    owner_title: 'মালিকের নিয়ন্ত্রণ', owner_only: 'শুধুমাত্র মালিকের জন্য — এই পৃষ্ঠা দেখতে মালিকের অ্যাকাউন্টে লগ ইন করুন।',
    owner_pending: 'অপেক্ষমাণ পোস্ট', owner_bookings: 'বুকিং', owner_settings: 'ফি ও পেমেন্ট সেটিংস',
    owner_no_pending: 'কোনো অপেক্ষমাণ পোস্ট নেই।', owner_no_bookings: 'এখনো কোনো বুকিং নেই।',
    approve: 'অনুমোদন', reject: 'বাতিল', confirm_pay: 'পেমেন্ট নিশ্চিত করুন',
    owner_packs: 'নিশ্চিতকরণের অপেক্ষায় থাকা মেসেজ প্যাক', owner_no_packs: 'নিশ্চিতকরণের অপেক্ষায় কোনো মেসেজ প্যাক নেই।',
    owner_users: 'ব্যবহারকারী ও যাচাই', owner_manual_note: 'ইমেইল বা SMS যাচাই সেট আপ না থাকলে এখান থেকে ব্যবহারকারীকে যাচাই করুন।',
    owner_no_users: 'এখনো কোনো ব্যবহারকারী নেই।', owner_verify_email: 'ইমেইল যাচাই করুন', owner_verify_phone: 'ফোন যাচাই করুন',
    owner_user_verified: 'ব্যবহারকারী যাচাই হয়েছে।',
    s_chat_fee: 'চ্যাট ফি — ৫ মেসেজের প্যাক প্রতি $২ (সেন্ট)', s_video_fee: 'ভিডিও ফি (সেন্ট)',
    s_bkash: 'বিকাশ নির্দেশনা', s_rocket: 'রকেট নির্দেশনা', s_card: 'কার্ড নির্দেশনা', s_support: 'সহায়তার যোগাযোগ',
    save_settings: 'সেটিংস সংরক্ষণ করুন', settings_saved: 'সেটিংস সংরক্ষিত হয়েছে।',
    overview: 'সারসংক্ষেপ', ov_waiting: 'অপেক্ষমাণ পোস্ট', ov_live: 'বাজারে লাইভ', ov_pay_waiting: 'পেমেন্টের অপেক্ষায়', ov_confirmed: 'নিশ্চিত রুম',
    nav_profile: 'আমার প্রোফাইল', profile_title: 'আমার প্রোফাইল',
    profile_photo: 'প্রোফাইলের ছবি', profile_photo_hint: 'JPG, PNG, WebP বা GIF। ছবি নিজে থেকে ছোট করা হবে।',
    profile_photo_change: 'ছবি বদলান', profile_photo_remove: 'ছবি সরান',
    pf_name: 'নাম', pf_title: 'পদবি', pf_title_ph: 'যেমন: গার্মেন্টস রপ্তানিকারক',
    pf_address: 'ঠিকানা', pf_address_ph: 'শহর, দেশ',
    pf_company: 'কোম্পানি', pf_about: 'সম্পর্কে', pf_bio: 'বায়ো', pf_bio_ph: 'আপনার সম্পর্কে কয়েক লাইন',
    pf_desc: 'বিবরণ', pf_desc_ph: 'আপনি বা আপনার ব্যবসা সম্পর্কে — কী বিক্রি করেন বা কী দরকার',
    pf_phone: 'ফোন নম্বর', pf_phone_ph: 'যেমন: 1XXXXXXXXX',
    pf_phone_hint: 'দেশের কোডসহ, যাতে যেকোনো দেশের ক্রেতা-বিক্রেতা আপনাকে কল করতে পারে।',
    pf_country: 'দেশ', pf_phone_invalid: 'দেশের কোডসহ সঠিক ফোন নম্বর দিন (যেমন: +880 1XXXXXXXXX)।',
    profile_save: 'প্রোফাইল সংরক্ষণ করুন', profile_saved: 'প্রোফাইল সংরক্ষিত হয়েছে।',
    profile_view: 'আমার পাবলিক প্রোফাইল দেখুন', profile_posts: 'পোস্ট',
    profile_no_posts: 'এখনো কোনো পোস্ট নেই।', profile_not_found: 'প্রোফাইল পাওয়া যায়নি।',
    nav_profiles: 'প্রোফাইল',
    profiles_title: 'প্রোফাইল', profiles_sub: 'KSP Sourcing EXIM-এর ক্রেতা ও বিক্রেতারা।',
    profiles_search: 'নাম, পদবি বা ঠিকানা দিয়ে খুঁজুন…',
    profiles_all: 'সবাই', profiles_sellers: 'বিক্রেতা', profiles_buyers: 'ক্রেতা',
    profiles_empty: 'এখনো কোনো প্রোফাইল নেই।', profiles_view_all: 'সব প্রোফাইল দেখুন',
    verify_title: 'অ্যাকাউন্ট যাচাই করুন',
    verify_sub: 'পোস্ট করতে ও চ্যাট বা ভিডিও কল বুক করতে আপনার ইমেইল ও ফোন নম্বর যাচাই করুন। ব্রাউজ করা সবার জন্য ফ্রি।',
    verify_email: 'ইমেইল', verify_phone: 'ফোন নম্বর',
    verify_email_done: 'ইমেইল যাচাই হয়েছে', verify_phone_done: 'ফোন যাচাই হয়েছে',
    verify_email_pending: 'ইমেইল যাচাই হয়নি', verify_phone_pending: 'ফোন যাচাই হয়নি',
    verify_send_code: 'কোড পাঠান', verify_resend: 'নতুন কোড পাঠান',
    verify_code_ph: '৬ সংখ্যার কোড', verify_confirm: 'যাচাই করুন',
    verify_email_sent: 'কোড পাঠানো হয়েছে! আপনার ইমেইল দেখুন।',
    verify_email_done_msg: 'আপনার ইমেইল যাচাই হয়েছে।',
    verify_phone_done_msg: 'আপনার ফোন নম্বর যাচাই হয়েছে।',
    verify_setup_email: 'ইমেইল যাচাই সেট আপ করা হচ্ছে — মালিক শীঘ্রই এটি চালু করবেন।',
    verify_setup_phone: 'ফোন যাচাই সেট আপ করা হচ্ছে — মালিক শীঘ্রই এটি চালু করবেন।',
    verify_phone_send: 'SMS কোড পাঠান',
    verify_phone_hint: 'আপনার প্রোফাইলের ফোন নম্বরে কোড পাঠানো হবে। প্রথমে নম্বরটি ঠিক আছে কি না দেখুন।',
    verify_phone_no_number: 'প্রথমে আপনার প্রোফাইলে ফোন নম্বর যোগ করুন, তারপর যাচাই করুন।',
    verify_not_verified: 'প্রথমে আপনার ইমেইল ও ফোন নম্বর যাচাই করুন — যাচাই করতে আমার প্রোফাইল খুলুন।',
    badge_verified: 'যাচাইকৃত', badge_email: 'ইমেইল যাচাই হয়েছে', badge_phone: 'ফোন যাচাই হয়েছে',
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
let appConfig = null; // { email_configured, phone_configured, firebase } from /api/config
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
  if (logged) {
    chip.textContent = user.name || user.email;
    chip.title = t('nav_profile');
    chip.style.cursor = 'pointer';
  }
  document.getElementById('ownerBtn').classList.toggle('hidden', !(logged && user.is_owner));
  document.getElementById('ownerTab').classList.toggle('hidden', !(logged && user.is_owner));
}
let authMode = 'login';
// M1 fix: never leave a previous user's email/password sitting in the
// sign-in form. Clear all three fields whenever the modal opens, closes,
// or the user logs out (shared-device safety).
function clearAuthForm() {
  document.getElementById('authName').value = '';
  document.getElementById('authEmail').value = '';
  document.getElementById('authPass').value = '';
  document.getElementById('authError').classList.add('hidden');
}
function openAuth(mode) {
  authMode = mode || 'login';
  clearAuthForm();
  syncAuthTabs();
  document.getElementById('authModal').classList.remove('hidden');
}
function closeAuthModal() {
  document.getElementById('authModal').classList.add('hidden');
  clearAuthForm();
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
async function doLogout() { setToken(null); user = null; updateHeader(); clearAuthForm(); toast(t('nav_logout')); route(); }

/* ---------- Language ---------- */
function applyLang() {
  document.documentElement.lang = lang === 'bn' ? 'bn' : 'en';
  document.documentElement.classList.toggle('bn', lang === 'bn');
  document.getElementById('langToggle').textContent = lang === 'bn' ? 'English' : 'বাংলা';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('option[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  updateFooterSupport();
  syncAuthTabs();
  route(); // re-render current view in the new language
}
function updateFooterSupport() {
  const el = document.getElementById('footerSupport');
  if (!el) return;
  const contact = settings && settings.support_contact ? settings.support_contact : '';
  el.classList.toggle('hidden', !contact);
  if (contact) el.textContent = t('support_contact') + ': ' + contact;
}

/* ---------- Views ---------- */
const app = document.getElementById('app');

function stopRoom() {
  roomTimers.forEach(clearInterval); roomTimers = [];
  if (pc) { try { pc.close(); } catch (e) {} pc = null; }
  if (localStream) { localStream.getTracks().forEach((tr) => tr.stop()); localStream = null; }
}

async function viewHome() {
  let counts = {};
  try {
    const res = await api('/api/listings');
    const items = Array.isArray(res) ? res : (res.listings || []);
    items.forEach((l) => { counts[l.category] = (counts[l.category] || 0) + 1; });
  } catch (e) { /* market counts stay 0 */ }
  const cats = CATEGORIES.map((c, i) => {
    const n = counts[c.key] || 0;
    return `<div class="cat-card${i === 0 ? ' cat-card--wide' : ''}" data-cat="${c.key}">
      <img src="${c.img}" alt="${esc(lang === 'bn' ? c.bn : c.en)}" loading="lazy">
      <div class="cat-body"><h3 class="cat-title">${esc(lang === 'bn' ? c.bn : c.en)}</h3>
      <p class="cat-blurb">${esc(lang === 'bn' ? c.blurbBn : c.blurbEn)}</p>
      <p class="cat-count">${n} ${esc(t('cat_offers'))}</p></div></div>`;
  }).join('');
  app.innerHTML = `
  <section class="hero"><div class="hero-inner">
    <span class="hero-stamp">${esc(t('hero_stamp'))}</span>
    <h1>${esc(t('hero_title'))}</h1>
    <p class="hero-sub">${esc(t('hero_sub'))}</p>
    <div class="hero-ctas">
      <a class="btn btn-white" href="#/post">${esc(t('hero_cta_sell'))}</a>
      <a class="btn btn-red" href="#/market">${esc(t('hero_cta_buy'))}</a>
      <a class="btn btn-outline-light btn-browse" href="#/market">${esc(t('hero_cta_market'))}</a>
    </div>
    <p class="hero-caption">${esc(t('hero_caption'))}</p>
  </div></section>
  <section class="section"><h2>${esc(t('price_title'))}</h2><div class="grid grid-4">
    <div class="card price-card"><div class="price-label">${esc(t('price_card_account'))}</div><div class="price-value">Free</div><p class="muted">${esc(t('price_free_d'))}</p></div>
    <div class="card price-card"><div class="price-label">${esc(t('price_card_post'))}</div><div class="price-value">Free</div><p class="muted">${esc(t('price_post_d'))}</p></div>
    <div class="card price-card"><div class="price-label">${esc(t('price_card_chat'))}</div><div class="price-value">US$2.00 <small>${esc(t('price_chat_per'))}</small></div><p class="muted">${esc(t('price_chat_d'))}</p></div>
    <div class="card price-card price-card--featured"><div class="price-label">${esc(t('price_card_video'))}</div><div class="price-value">US$5.00 <small>${esc(t('price_video_per'))}</small></div><p class="muted">${esc(t('price_video_d'))}</p></div>
  </div></section>
  <section class="section"><h2>${esc(t('cats_title'))}</h2><div class="cat-grid">${cats}</div>
  <p><a class="btn btn-ghost" href="#/profiles">${esc(t('profiles_view_all'))}</a></p></section>
  <section class="section"><h2>${esc(t('how_title'))}</h2><div class="steps">
    <div class="step"><div class="step-num step-num--accent">1</div><h3>${esc(t('how_1'))}</h3></div>
    <div class="step"><div class="step-num step-num--red">2</div><h3>${esc(t('how_2'))}</h3></div>
    <div class="step"><div class="step-num step-num--accent">3</div><h3>${esc(t('how_3'))}</h3></div>
  </div></section>
  <section class="section"><h2>${esc(t('pay_way_title'))}</h2>
    <div class="pay-row">
      <span class="pay-badge pay-badge--bkash">bKash</span>
      <span class="pay-badge pay-badge--rocket">Rocket</span>
      <span class="pay-badge pay-badge--visa">VISA</span>
      <span class="pay-badge pay-badge--mc"><span class="mc-circles"><i></i><i></i></span></span>
      <span class="pill-ready">${esc(t('pay_ready'))}</span>
    </div>
    <p class="muted">${esc(t('pay_card_note'))}</p>
    <p class="safety">${esc(t('footer_note'))}</p>
  </section>
  <section class="section"><h2>${esc(t('trust_title'))}</h2><div class="card">
    <p>✓ ${esc(t('trust_1'))}</p><p>✓ ${esc(t('trust_2'))}</p><p>✓ ${esc(t('trust_3'))}</p><p>✓ ${esc(t('trust_4'))}</p>
  </div></section>`;
  app.querySelectorAll('.cat-card').forEach((el) => {
    el.addEventListener('click', () => { location.hash = '#/market?category=' + encodeURIComponent(el.dataset.cat); });
  });
}

function listingCard(l) {
  const img = CAT_IMG[l.category] || '/images/garments.jpg';
  const kindLine = l.type === 'request'
    ? `<p class="listing-kind listing-kind--request">${esc(t('request'))}</p>`
    : `<p class="listing-kind listing-kind--offer">${esc(t('offer'))}</p>`;
  return `<article class="card listing-card">
    <img class="listing-img" src="${img}" alt="${esc(catName(l.category))}" loading="lazy">
    <div class="listing-body">
      ${kindLine}
      <h3 class="listing-title">${esc(l.title)}</h3>
      <p class="listing-sub">${l.seller_id ? `<a class="seller-link" href="#/profile/${encodeURIComponent(l.seller_id)}">${esc(l.seller_name || '')}</a>${l.seller_name ? ' · ' : ''}` : `${esc(l.seller_name || '')}${l.seller_name ? ' · ' : ''}`}${esc(catName(l.category))}</p>
      <p class="listing-desc clamp3 muted">${esc(l.description || '')}</p>
      <p class="listing-price">${esc(l.price != null ? (l.currency || 'USD') + ' ' + l.price : '')} <span class="muted small">${esc(l.quantity || '')} ${esc(l.unit || '')}</span></p>
      <div class="listing-actions">
        <button class="btn btn-primary btn-block" data-book-open="${l.id}">${esc(t('listing_cta'))}</button>
      </div>
    </div></article>`;
}

async function viewMarket() {
  const params = new URLSearchParams((location.hash.split('?')[1] || ''));
  const q0 = params.get('q') || '', cat0 = params.get('category') || '', type0 = params.get('type') || '';
  let curQ = q0, curCat = cat0, curType = type0;
  const catPills = [`<button type="button" class="pill pill-cat" data-cat="">${esc(t('market_all'))}</button>`].concat(
    CATEGORIES.map((c) => `<button type="button" class="pill pill-cat" data-cat="${c.key}">${esc(lang === 'bn' ? c.bn : c.en)}</button>`)).join('');
  app.innerHTML = `<h1>${esc(t('market_title'))}</h1>
  <p class="market-price-line">${esc(t('market_price_line'))}</p>
  <p><a class="btn btn-ghost btn-sm" href="#/profiles">${esc(t('profiles_view_all'))}</a></p>
  <div class="filters">
    <input id="fQ" type="search" placeholder="${esc(t('market_search'))}" value="${esc(q0)}">
  </div>
  <div class="filters"><div class="pill-row" id="typePills">
    <button type="button" class="pill pill-kind" data-type="">${esc(t('market_type_all'))}</button>
    <button type="button" class="pill pill-kind" data-type="offer">${esc(t('market_type_offer'))}</button>
    <button type="button" class="pill pill-kind" data-type="request">${esc(t('market_type_request'))}</button>
  </div></div>
  <div class="filters"><div class="pill-row" id="catPills">${catPills}</div></div>
  <div id="marketResults"><p class="muted">${esc(t('loading'))}</p></div>`;
  const syncPills = () => {
    document.querySelectorAll('.pill-kind').forEach((b) => b.classList.toggle('pill--kind-active', b.dataset.type === curType));
    document.querySelectorAll('.pill-cat').forEach((b) => b.classList.toggle('pill--cat-active', b.dataset.cat === curCat));
  };
  const load = async () => {
    const box = document.getElementById('marketResults');
    try {
      const qs = new URLSearchParams();
      if (curQ) qs.set('q', curQ); if (curCat) qs.set('category', curCat); if (curType) qs.set('type', curType);
      const list = await api('/api/listings?' + qs.toString());
      const items = Array.isArray(list) ? list : (list.listings || []);
      // Sell offers and buy requests stay visually separated: each gets its
      // own section. A type pill shows only that section.
      const section = (rows, title) => rows.length
        ? `<div class="section"><h2>${esc(title)}</h2><div class="grid grid-3">${rows.map(listingCard).join('')}</div></div>` : '';
      box.innerHTML = items.length
        ? (curType === 'offer' ? section(items, t('market_type_offer'))
          : curType === 'request' ? section(items, t('market_type_request'))
          : section(items.filter((l) => l.type === 'offer'), t('market_type_offer'))
            + section(items.filter((l) => l.type === 'request'), t('market_type_request')))
        : `<div class="empty"><h3>${esc(t('market_empty_title'))}</h3><p>${esc(t('no_listings'))}</p><a class="btn btn-primary" href="#/post">${esc(t('market_empty_cta'))}</a></div>
           <p class="notice-gold">${esc(t('trade_note'))}</p>`;
      bindBookOpenButtons(box);
    } catch (e) { box.innerHTML = `<p class="error">${esc(e.message)}</p>`; }
  };
  document.getElementById('fQ').addEventListener('input', (e) => { curQ = e.target.value.trim(); clearTimeout(load._t); load._t = setTimeout(load, 300); });
  document.querySelectorAll('.pill-kind').forEach((b) => b.addEventListener('click', () => { curType = b.dataset.type; syncPills(); load(); }));
  document.querySelectorAll('.pill-cat').forEach((b) => b.addEventListener('click', () => { curCat = b.dataset.cat; syncPills(); load(); }));
  syncPills();
  load();
}

/* ---------- My bookings — its own view (#/bookings), reached from "Book" ---------- */
async function viewBookings() {
  app.innerHTML = `<h1>${esc(t('bookings_title'))}</h1><div id="myBookings"><p class="muted">${esc(t('loading'))}</p></div>`;
  const box = document.getElementById('myBookings');
  if (!user) { box.innerHTML = `<p class="muted">${esc(t('login_needed'))}</p>`; return; }
  try {
    const b = await api('/api/bookings/mine');
    const items = Array.isArray(b) ? b : (b.bookings || []);
    box.innerHTML = items.length ? items.map(bookingCard).join('') : `<p class="muted">${esc(t('no_bookings'))}</p>`;
    bindTxnButtons(box);
  } catch (e) { box.innerHTML = `<p class="error">${esc(e.message)}</p>`; }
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
    <div class="listing-meta"><span class="badge ${b.kind === 'video' ? 'badge-request' : 'badge-offer'}">${esc(b.kind || '')}</span>${bookingStatusBadge(b)}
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

/* ---------- Booking flow (service cards -> book -> payment detail) ---------- */
function bindBookOpenButtons(root) {
  root.querySelectorAll('[data-book-open]').forEach((btn) => {
    btn.addEventListener('click', () => openBookModal(btn.dataset.bookOpen));
  });
}
function openBookModal(listingId) {
  if (!user) { openAuth('login'); toast(t('login_needed')); return; }
  if (!user.verified) {
    toast(t('verify_not_verified'));
    showMsg(t('verify_title'), `<p>${esc(t('verify_not_verified'))}</p><p><a class="btn btn-primary" href="#/my-profile">${esc(t('verify_title'))}</a></p>`);
    return;
  }
  let kind = 'chat';
  const chatFee = settings ? settings.chat_fee_cents : 200;
  const videoFee = settings ? settings.video_fee_cents : 500;
  const totalHTML = () => `<div class="total-box"><span>${kind === 'chat' ? esc(t('book_chat')) : esc(t('book_video'))}</span><span class="total-price">${esc(money(kind === 'chat' ? chatFee : videoFee))}</span></div>`;
  showMsg(t('book_title'),
    `<div class="service-cards">
      <button type="button" class="service-card selected" id="svcChat"><h3>${esc(t('book_chat'))}</h3><div class="svc-price">${esc(money(chatFee))}</div><p class="muted small">${esc(t('book_chat_d'))}</p></button>
      <button type="button" class="service-card" id="svcVideo"><h3>${esc(t('book_video'))}</h3><div class="svc-price">${esc(money(videoFee))}</div><p class="muted small">${esc(t('book_video_d'))}</p></button>
    </div>
    <div id="bookTotal">${totalHTML()}</div>
    <p class="safety small">${esc(t('footer_note'))}</p>
    <button class="btn btn-primary btn-block" id="bookSubmit">${esc(t('book_submit'))}</button>`);
  const select = (k) => {
    kind = k;
    document.getElementById('svcChat').classList.toggle('selected', k === 'chat');
    document.getElementById('svcVideo').classList.toggle('selected', k === 'video');
    document.getElementById('bookTotal').innerHTML = totalHTML();
  };
  document.getElementById('svcChat').addEventListener('click', () => select('chat'));
  document.getElementById('svcVideo').addEventListener('click', () => select('video'));
  document.getElementById('bookSubmit').addEventListener('click', async () => {
    const btn = document.getElementById('bookSubmit');
    btn.disabled = true;
    try {
      const b = await api('/api/bookings', { method: 'POST', body: JSON.stringify({ listing_id: listingId, kind }) });
      const booking = b.booking || b;
      const instr = payText(b);
      const code = booking.meeting_code || booking.code || '';
      showMsg(t('bookings_title'),
        `<div class="code-card"><p class="code-label">${esc(t('meeting_code'))}</p><p class="code-big">${esc(code)}</p></div>
         <div class="card"><p><strong>${esc(kind === 'chat' ? t('book_chat') : t('book_video'))}</strong> · ${esc(t('price'))}: ${esc(money(booking.fee_cents))} · ${bookingStatusBadge(booking)}</p></div>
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
    } catch (e) { toast(e.message); btn.disabled = false; }
  });
}

function viewPost() {
  if (!user) {
    app.innerHTML = `<div class="narrow"><h1>${esc(t('post_title'))}</h1><p>${esc(t('login_needed'))}</p><button class="btn btn-primary" id="postLogin">${esc(t('nav_login'))}</button></div>`;
    document.getElementById('postLogin').addEventListener('click', () => openAuth('login'));
    return;
  }
  if (!user.verified) {
    app.innerHTML = `<div class="narrow"><h1>${esc(t('post_title'))}</h1>
      <div class="card"><p>${esc(t('verify_not_verified'))}</p>
      <p><a class="btn btn-primary" href="#/my-profile">${esc(t('verify_title'))}</a></p></div></div>`;
    return;
  }
  app.innerHTML = `<div class="narrow"><h1>${esc(t('post_title'))}</h1>
  <p class="disclaimer"><strong>${esc(t('post_fee_note'))}</strong></p>
  <form id="postForm" class="card">
    <div class="toggle2" id="pTypeToggle">
      <button type="button" data-ptype="offer" class="active">${esc(t('offer'))}</button>
      <button type="button" data-ptype="request">${esc(t('request'))}</button>
    </div>
    <input type="hidden" id="pType" value="offer">
    <div class="field"><label for="pCat">${esc(t('f_category'))}</label>
      <select id="pCat">${CATEGORIES.map((c) => `<option value="${c.key}">${esc(lang === 'bn' ? c.bn : c.en)}</option>`).join('')}</select></div>
    <div class="field"><label for="pTitle">${esc(t('f_title'))}</label><input id="pTitle" required maxlength="120"></div>
    <div class="field"><label for="pDesc">${esc(t('f_desc'))}</label><textarea id="pDesc" required></textarea></div>
    <div class="form-row">
      <div class="field"><label for="pQty">${esc(t('f_qty'))}</label><input id="pQty" type="number" min="0" step="any"></div>
      <div class="field"><label for="pUnit">${esc(t('f_unit'))}</label><input id="pUnit" placeholder="pcs / kg / container"></div>
      <div class="field"><label for="pPrice">${esc(t('f_price'))}</label><input id="pPrice" type="number" min="0" step="any"></div>
      <div class="field"><label for="pCurr">${esc(t('f_currency'))}</label>
        <select id="pCurr"><option>USD</option><option>BDT</option><option>EUR</option></select></div>
    </div>
    <div class="free-box"><div class="free-price">${esc(t('post_free_price'))}</div><p>${esc(t('post_free_note'))}</p></div>
    <p id="postError" class="error hidden"></p>
    <button class="btn btn-primary btn-block" type="submit">${esc(t('submit_post'))}</button>
  </form>
  <div id="postResult"></div></div>`;
  document.querySelectorAll('#pTypeToggle button').forEach((b) => b.addEventListener('click', () => {
    document.getElementById('pType').value = b.dataset.ptype;
    document.querySelectorAll('#pTypeToggle button').forEach((x) => x.classList.toggle('active', x === b));
  }));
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
  if (!user) { app.innerHTML = `<div class="narrow"><h1>${esc(t('myposts_title'))}</h1><p>${esc(t('login_needed'))}</p></div>`; return; }
  app.innerHTML = `<div class="narrow"><h1>${esc(t('myposts_title'))}</h1><div id="mpList"><p class="muted">${esc(t('loading'))}</p></div></div>`;
  try {
    const res = await api('/api/listings/mine');
    const items = Array.isArray(res) ? res : (res.listings || []);
    const badge = (s) => s === 'approved' || s === 'live'
      ? `<span class="badge badge-live">${esc(t('status_live'))}</span>`
      : s === 'rejected' ? `<span class="badge badge-rejected">${esc(t('status_rejected'))}</span>`
      : `<span class="badge badge-waiting">${esc(t('status_waiting'))}</span>`;
    document.getElementById('mpList').innerHTML = items.length
      ? items.map((l) => `<article class="card"><div class="listing-meta">${badge(l.status)}<span class="badge badge-plain">${esc(catName(l.category))}</span></div>
          <h3>${esc(l.title)}</h3><p class="muted">${esc(l.description || '')}</p>
          <p>${esc(t('qty'))}: ${esc(l.quantity || '—')} ${esc(l.unit || '')} · ${esc(t('price'))}: ${esc(l.price != null ? (l.currency || 'USD') + ' ' + l.price : '—')}</p></article>`).join('')
      : `<div class="empty">${esc(t('no_myposts'))}</div>`;
  } catch (e) { document.getElementById('mpList').innerHTML = `<p class="error">${esc(e.message)}</p>`; }
}

function viewCalculator() {
  app.innerHTML = `<div class="narrow"><h1>${esc(t('calc_title'))}</h1><p class="muted">${esc(t('calc_sub'))}</p>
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
  <p class="disclaimer">${esc(t('calc_disclaimer'))}</p></div>`;
  document.getElementById('calcForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const cost = Number(document.getElementById('cCost').value || 0);
    const freight = Number(document.getElementById('cFreight').value || 0);
    const ins = Number(document.getElementById('cIns').value || 0);
    const other = Number(document.getElementById('cOther').value || 0);
    const fob = cost + other;
    const cif = fob + freight + ins;
    // m1 fix: the disclaimer already sits under the form — do not repeat
    // it inside the result box (it showed twice after calculating).
    document.getElementById('calcOut').innerHTML = `<div class="result-box">
      <p>${esc(t('calc_fob'))}: <span class="big">$${fob.toFixed(2)}</span></p>
      <p>${esc(t('calc_cif'))}: <span class="big">$${cif.toFixed(2)}</span></p></div>`;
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
  app.innerHTML = `<div class="narrow"><h1>${esc(t('docs_title'))}</h1><p class="muted">${esc(t('docs_sub'))}</p>
  <div class="card">${DOCS.map(([en, bn], i) => `<label class="check-row"><input type="checkbox" id="doc${i}"> <span>${esc(lang === 'bn' ? bn : en)}</span></label>`).join('')}</div>
  <p class="disclaimer">${esc(t('docs_disclaimer'))}</p></div>`;
}

function viewPolicy() {
  const contact = settings && settings.support_contact ? esc(settings.support_contact) : null;
  app.innerHTML = `<div class="narrow"><h1>${esc(t('policy_title'))}</h1>
  <section class="policy-section"><h3>${esc(t('policy_how'))}</h3><p>${esc(t('policy_how_d'))}</p></section>
  <section class="policy-section"><h3>${esc(t('policy_verify'))}</h3><p>${esc(t('policy_verify_d'))}</p></section>
  <section class="policy-section"><h3>${esc(t('policy_refund'))}</h3><p>${esc(t('policy_refund_d'))}</p></section>
  <section class="policy-section"><h3>${esc(t('policy_privacy'))}</h3><p>${esc(t('policy_privacy_d'))}</p></section>
  <section class="policy-section"><h3>${esc(t('policy_trade'))}</h3><p>${esc(t('policy_trade_d'))}</p></section>
  <section class="policy-section"><h3>${esc(t('policy_support'))}</h3><p>${contact || esc(t('policy_support_d'))}</p></section>
  <p class="safety">${esc(t('footer_note'))}</p></div>`;
}

function viewSupport() {
  const contact = settings && settings.support_contact ? esc(settings.support_contact) : null;
  app.innerHTML = `<div class="narrow"><h1>${esc(t('support_title'))}</h1><div class="card">
    ${contact ? `<p><strong>${esc(t('support_contact'))}:</strong></p><p>${contact}</p>` : `<p>${esc(t('support_none'))}</p>`}
  </div></div>`;
}

/* ---------- Profiles ---------- */
function profilePhotoHTML(p, cls) {
  const c = cls || 'profile-photo';
  if (p && p.photo) return `<img class="${c}" src="${esc(p.photo)}" alt="${esc(p.name || '')}">`;
  const initial = ((p && p.name) || '?').trim().charAt(0).toUpperCase();
  return `<span class="${c} profile-photo--fallback" aria-hidden="true">${esc(initial)}</span>`;
}
function roleBadge(role) {
  return role === 'buyer'
    ? `<span class="badge badge-request">${esc(t('role_buyer'))}</span>`
    : `<span class="badge badge-offer">${esc(t('role_seller'))}</span>`;
}
// Verification badges: a full "Verified" badge when both email and phone
// are verified, otherwise small badges for whichever one is done.
function verifiedBadgesHTML(u) {
  if (!u) return '';
  if (u.verified) return ` <span class="badge badge-verified">✓ ${esc(t('badge_verified'))}</span>`;
  const parts = [];
  if (u.email_verified) parts.push(`<span class="badge badge-partial">✓ ${esc(t('badge_email'))}</span>`);
  if (u.phone_verified) parts.push(`<span class="badge badge-partial">✓ ${esc(t('badge_phone'))}</span>`);
  return parts.length ? ' ' + parts.join(' ') : '';
}

/* ---------- Firebase (phone verification, loaded only when needed) ---------- */
// The Firebase JS SDK (compat build) is loaded lazily from Google's CDN and
// only when the user opens the phone-verification step — and only when the
// server says Firebase is configured. Nothing loads when it is not set up.
let firebaseLoadPromise = null;
let firebaseApp = null;
function loadFirebase() {
  if (firebaseLoadPromise) return firebaseLoadPromise;
  firebaseLoadPromise = new Promise((resolve, reject) => {
    if (window.firebase && window.firebase.auth) return resolve(window.firebase);
    const load = (src) => new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res;
      s.onerror = () => rej(new Error(t('err_generic')));
      document.head.appendChild(s);
    });
    (async () => {
      try {
        await load('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
        await load('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js');
        resolve(window.firebase);
      } catch (e) { reject(e); }
    })();
  });
  return firebaseLoadPromise;
}
async function getFirebaseAuth() {
  if (!appConfig || !appConfig.firebase) throw new Error(t('verify_setup_phone'));
  const fb = await loadFirebase();
  if (!firebaseApp) firebaseApp = fb.initializeApp(appConfig.firebase);
  return firebaseApp.auth();
}
// Resize a photo file to max 400px wide JPEG (quality 0.82) and return a data URL.
function resizePhoto(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxW = 400;
      const scale = Math.min(1, maxW / img.naturalWidth);
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(img.src); reject(new Error(t('err_generic'))); };
    img.src = URL.createObjectURL(file);
  });
}

function viewMyProfile() {
  if (!user) {
    app.innerHTML = `<div class="narrow"><h1>${esc(t('profile_title'))}</h1><p>${esc(t('login_needed'))}</p><button class="btn btn-primary" id="pfLogin">${esc(t('nav_login'))}</button></div>`;
    document.getElementById('pfLogin').addEventListener('click', () => openAuth('login'));
    return;
  }
  const u = user;
  app.innerHTML = `<div class="narrow"><h1>${esc(t('profile_title'))}</h1>
  <p><a class="btn btn-ghost btn-sm" href="#/profile/${encodeURIComponent(u.id)}">${esc(t('profile_view'))}</a></p>
  <div class="card verify-box">
    <h3>${esc(t('verify_title'))}</h3>
    <p class="muted small">${esc(t('verify_sub'))}</p>
    <div class="verify-row">
      <p><strong>${esc(t('verify_email'))}:</strong> ${esc(u.email)} ${u.email_verified ? `<span class="badge badge-verified">✓ ${esc(t('verify_email_done'))}</span>` : `<span class="badge badge-partial">${esc(t('verify_email_pending'))}</span>`}</p>
      ${u.email_verified ? `<p class="muted small">${esc(t('verify_email_done_msg'))}</p>` : `
      <div id="vfEmailSetup" class="hidden"><p class="muted small">${esc(t('verify_setup_email'))}</p></div>
      <div id="vfEmailBox">
        <button class="btn btn-sm" type="button" id="vfEmailSend">${esc(t('verify_send_code'))}</button>
        <div id="vfEmailCodeRow" class="verify-code-row hidden">
          <input id="vfEmailCode" maxlength="6" inputmode="numeric" autocomplete="one-time-code" placeholder="${esc(t('verify_code_ph'))}">
          <button class="btn btn-sm btn-primary" type="button" id="vfEmailConfirm">${esc(t('verify_confirm'))}</button>
        </div>
        <p id="vfEmailErr" class="error hidden"></p>
        <p id="vfEmailOk" class="muted small hidden"></p>
      </div>`}
    </div>
    <div class="verify-row">
      <p><strong>${esc(t('verify_phone'))}:</strong> ${u.phone ? esc(u.phone) : '—'} ${u.phone_verified ? `<span class="badge badge-verified">✓ ${esc(t('verify_phone_done'))}</span>` : `<span class="badge badge-partial">${esc(t('verify_phone_pending'))}</span>`}</p>
      ${u.phone_verified ? `<p class="muted small">${esc(t('verify_phone_done_msg'))}</p>` : `
      <div id="vfPhoneSetup" class="hidden"><p class="muted small">${esc(t('verify_setup_phone'))}</p></div>
      <div id="vfPhoneBox">
        <p class="muted small">${esc(t('verify_phone_hint'))}</p>
        <button class="btn btn-sm" type="button" id="vfPhoneSend">${esc(t('verify_phone_send'))}</button>
        <div id="vfPhoneCodeRow" class="verify-code-row hidden">
          <input id="vfPhoneCode" maxlength="6" inputmode="numeric" autocomplete="one-time-code" placeholder="${esc(t('verify_code_ph'))}">
          <button class="btn btn-sm btn-primary" type="button" id="vfPhoneConfirm">${esc(t('verify_confirm'))}</button>
        </div>
        <p id="vfPhoneErr" class="error hidden"></p>
        <div id="vfRecaptcha"></div>
      </div>`}
    </div>
  </div>
  <form id="pfForm" class="card">
    <div class="field"><label>${esc(t('profile_photo'))}</label>
      <div class="photo-row">
        <span id="pfPreview">${profilePhotoHTML(u, 'profile-photo profile-photo--sm')}</span>
        <span>
          <label class="btn btn-sm" for="pfPhotoInput">${esc(t('profile_photo_change'))}</label>
          <input id="pfPhotoInput" type="file" accept="image/*" class="hidden">
          <button class="btn btn-sm btn-ghost" type="button" id="pfPhotoRemove">${esc(t('profile_photo_remove'))}</button>
        </span>
      </div>
      <p class="muted small">${esc(t('profile_photo_hint'))}</p>
    </div>
    <div class="field"><label for="pfName">${esc(t('pf_name'))}</label><input id="pfName" required maxlength="120" value="${esc(u.name || '')}"></div>
    <div class="field"><label for="pfTitle">${esc(t('pf_title'))}</label><input id="pfTitle" maxlength="120" placeholder="${esc(t('pf_title_ph'))}" value="${esc(u.title || '')}"></div>
    <div class="field"><label for="pfCompany">${esc(t('pf_company'))}</label><input id="pfCompany" maxlength="120" value="${esc(u.company || '')}"></div>
    <div class="field"><label for="pfAddress">${esc(t('pf_address'))}</label><input id="pfAddress" maxlength="300" placeholder="${esc(t('pf_address_ph'))}" value="${esc(u.address || '')}"></div>
    <div class="field"><label for="pfPhone">${esc(t('pf_phone'))}</label>
      <div class="phone-row">
        <select id="pfCountry" aria-label="${esc(t('pf_country'))}">${COUNTRY_CODES.map((c) => `<option value="${c.code}">${esc(c.name)} (${c.code})</option>`).join('')}</select>
        <input id="pfPhone" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="20" placeholder="${esc(t('pf_phone_ph'))}">
      </div>
      <p class="muted small">${esc(t('pf_phone_hint'))}</p>
    </div>
    <div class="field"><label for="pfBio">${esc(t('pf_bio'))}</label><textarea id="pfBio" maxlength="500" placeholder="${esc(t('pf_bio_ph'))}">${esc(u.bio || '')}</textarea></div>
    <div class="field"><label for="pfAbout">${esc(t('pf_about'))}</label><textarea id="pfAbout" maxlength="1000">${esc(u.about || '')}</textarea></div>
    <div class="field"><label for="pfDesc">${esc(t('pf_desc'))}</label><textarea id="pfDesc" maxlength="5000" placeholder="${esc(t('pf_desc_ph'))}">${esc(u.description || '')}</textarea></div>
    <p id="pfError" class="error hidden"></p>
    <button class="btn btn-primary btn-block" type="submit">${esc(t('profile_save'))}</button>
  </form></div>`;
  let photoData = u.photo || '';
  // Split a stored international number into country code + local part.
  let phoneCode = '+880';
  let phoneLocal = '';
  if (u.phone) {
    const match = COUNTRY_CODES.slice().sort((a, b) => b.code.length - a.code.length)
      .find((c) => u.phone.startsWith(c.code));
    if (match) { phoneCode = match.code; phoneLocal = u.phone.slice(match.code.length); }
    else { phoneLocal = u.phone.replace(/^\+/, ''); }
  }
  document.getElementById('pfCountry').value = phoneCode;
  document.getElementById('pfPhone').value = phoneLocal;
  const input = document.getElementById('pfPhotoInput');
  input.addEventListener('change', async () => {
    const file = input.files && input.files[0];
    if (!file) return;
    try {
      photoData = await resizePhoto(file);
      document.getElementById('pfPreview').innerHTML = profilePhotoHTML({ photo: photoData, name: u.name }, 'profile-photo profile-photo--sm');
    } catch (e) { toast(e.message); }
    input.value = '';
  });
  document.getElementById('pfPhotoRemove').addEventListener('click', () => {
    photoData = '';
    document.getElementById('pfPreview').innerHTML = profilePhotoHTML({ photo: '', name: u.name }, 'profile-photo profile-photo--sm');
  });
  document.getElementById('pfForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('pfError');
    errEl.classList.add('hidden');
    // Combine country code + local number into one international number.
    const cc = document.getElementById('pfCountry').value;
    const localDigits = document.getElementById('pfPhone').value.replace(/[\s\-().]/g, '').replace(/^\+/, '').replace(/\D/g, '');
    let phone = '';
    if (localDigits) {
      const ccDigits = cc.slice(1);
      phone = '+' + (localDigits.startsWith(ccDigits) ? localDigits : ccDigits + localDigits);
      if (!/^\+[0-9]{7,15}$/.test(phone)) {
        errEl.textContent = t('pf_phone_invalid');
        errEl.classList.remove('hidden');
        return;
      }
    }
    const body = {
      name: document.getElementById('pfName').value.trim(),
      photo: photoData,
      title: document.getElementById('pfTitle').value.trim(),
      company: document.getElementById('pfCompany').value.trim(),
      address: document.getElementById('pfAddress').value.trim(),
      phone,
      bio: document.getElementById('pfBio').value.trim(),
      about: document.getElementById('pfAbout').value.trim(),
      description: document.getElementById('pfDesc').value.trim(),
    };
    try {
      const res = await api('/api/profile', { method: 'POST', body: JSON.stringify(body) });
      user = res.user || user;
      updateHeader();
      toast(t('profile_saved'));
      route();
    } catch (err) { errEl.textContent = err.message; errEl.classList.remove('hidden'); }
  });
  bindVerifySection();
}

// Verification section on "My profile": email code (via the server) and
// phone SMS code (via Firebase Phone Auth + invisible reCAPTCHA).
let phoneConfirmation = null;
let phoneRecaptcha = null;
function bindVerifySection() {
  // ---- Email ----
  const emailSend = document.getElementById('vfEmailSend');
  if (emailSend) {
    emailSend.addEventListener('click', async () => {
      const errEl = document.getElementById('vfEmailErr');
      const okEl = document.getElementById('vfEmailOk');
      errEl.classList.add('hidden'); okEl.classList.add('hidden');
      if (appConfig && !appConfig.email_configured) {
        document.getElementById('vfEmailSetup').classList.remove('hidden');
        document.getElementById('vfEmailBox').classList.add('hidden');
        return;
      }
      emailSend.disabled = true;
      try {
        await api('/api/verify/email/send', { method: 'POST' });
        document.getElementById('vfEmailCodeRow').classList.remove('hidden');
        emailSend.textContent = t('verify_resend');
        okEl.textContent = t('verify_email_sent');
        okEl.classList.remove('hidden');
      } catch (e) {
        errEl.textContent = e.message;
        errEl.classList.remove('hidden');
      }
      emailSend.disabled = false;
    });
    document.getElementById('vfEmailConfirm').addEventListener('click', async () => {
      const code = document.getElementById('vfEmailCode').value.trim();
      const errEl = document.getElementById('vfEmailErr');
      errEl.classList.add('hidden');
      try {
        const res = await api('/api/verify/email/confirm', { method: 'POST', body: JSON.stringify({ code }) });
        if (res.user) user = res.user;
        updateHeader();
        toast(t('verify_email_done_msg'));
        route();
      } catch (e) { errEl.textContent = e.message; errEl.classList.remove('hidden'); }
    });
  }
  // ---- Phone (Firebase SMS) ----
  const phoneSend = document.getElementById('vfPhoneSend');
  if (phoneSend) {
    phoneSend.addEventListener('click', async () => {
      const errEl = document.getElementById('vfPhoneErr');
      errEl.classList.add('hidden');
      if (appConfig && !appConfig.phone_configured) {
        document.getElementById('vfPhoneSetup').classList.remove('hidden');
        document.getElementById('vfPhoneBox').classList.add('hidden');
        return;
      }
      if (!user.phone) {
        errEl.textContent = t('verify_phone_no_number');
        errEl.classList.remove('hidden');
        return;
      }
      phoneSend.disabled = true;
      try {
        const auth = await getFirebaseAuth();
        const fb = window.firebase;
        if (phoneRecaptcha) { try { phoneRecaptcha.clear(); } catch (e) {} }
        phoneRecaptcha = new fb.auth.RecaptchaVerifier('vfRecaptcha', { size: 'invisible' });
        phoneConfirmation = await auth.signInWithPhoneNumber(user.phone, phoneRecaptcha);
        document.getElementById('vfPhoneCodeRow').classList.remove('hidden');
        phoneSend.textContent = t('verify_resend');
      } catch (e) {
        errEl.textContent = e.message || t('err_generic');
        errEl.classList.remove('hidden');
        if (phoneRecaptcha) { try { phoneRecaptcha.clear(); } catch (e2) {} phoneRecaptcha = null; }
      }
      phoneSend.disabled = false;
    });
    document.getElementById('vfPhoneConfirm').addEventListener('click', async () => {
      const code = document.getElementById('vfPhoneCode').value.trim();
      const errEl = document.getElementById('vfPhoneErr');
      errEl.classList.add('hidden');
      if (!phoneConfirmation) {
        errEl.textContent = t('verify_phone_send');
        errEl.classList.remove('hidden');
        return;
      }
      try {
        const result = await phoneConfirmation.confirm(code);
        const idToken = await result.user.getIdToken();
        const res = await api('/api/verify/phone/confirm', { method: 'POST', body: JSON.stringify({ idToken }) });
        if (res.user) user = res.user;
        phoneConfirmation = null;
        updateHeader();
        toast(t('verify_phone_done_msg'));
        route();
      } catch (e) { errEl.textContent = e.message; errEl.classList.remove('hidden'); }
    });
  }
}

async function viewProfile(id) {
  app.innerHTML = `<p class="muted">${esc(t('loading'))}</p>`;
  let data;
  try {
    data = await api('/api/users/' + encodeURIComponent(id) + '/profile');
  } catch (e) {
    app.innerHTML = `<div class="narrow"><h1>${esc(t('profile_title'))}</h1><p class="error">${esc(e.message || t('profile_not_found'))}</p></div>`;
    return;
  }
  const p = data.profile || {};
  const items = Array.isArray(data.listings) ? data.listings : [];
  app.innerHTML = `
  <div class="narrow">
    <div class="card profile-head">
      ${profilePhotoHTML(p)}
      <div class="profile-meta">
        <h1 class="profile-name">${esc(p.name || '')}${verifiedBadgesHTML(p)}</h1>
        ${p.title ? `<p class="profile-title">${esc(p.title)}</p>` : ''}
        <p>${roleBadge(p.role)}${p.company ? ` <span class="muted">· ${esc(p.company)}</span>` : ''}</p>
        ${p.address ? `<p class="muted">${esc(p.address)}</p>` : ''}
        ${p.phone ? `<p class="profile-phone"><a href="tel:${esc(p.phone)}">${esc(p.phone)}</a></p>` : ''}
      </div>
    </div>
    ${p.bio ? `<div class="card"><p class="profile-bio">${esc(p.bio)}</p></div>` : ''}
    ${p.about ? `<div class="card"><h3>${esc(t('pf_about'))}</h3><p>${esc(p.about)}</p></div>` : ''}
    ${p.description ? `<div class="card"><h3>${esc(t('pf_desc'))}</h3><p style="white-space:pre-wrap">${esc(p.description)}</p></div>` : ''}
    <div class="section"><h2>${esc(t('profile_posts'))}</h2>
      <div id="pfListings">${items.length ? `<div class="grid grid-3">${items.map(listingCard).join('')}</div>` : `<div class="empty">${esc(t('profile_no_posts'))}</div>`}</div>
    </div>
  </div>`;
  bindBookOpenButtons(document.getElementById('pfListings'));
}

/* ---------- Profiles list ---------- */
// Two separate tabs — Sellers and Buyers (plus All). Each tab shows only
// that role; the search box filters by name, title, company or address.
async function viewProfiles() {
  app.innerHTML = `<h1>${esc(t('profiles_title'))}</h1>
  <p class="muted">${esc(t('profiles_sub'))}</p>
  <div class="filters">
    <input id="pfSearch" type="search" placeholder="${esc(t('profiles_search'))}">
  </div>
  <div class="profile-tabs" role="tablist">
    <button type="button" class="profile-tab active" data-role="">${esc(t('profiles_all'))}</button>
    <button type="button" class="profile-tab" data-role="seller">${esc(t('profiles_sellers'))}</button>
    <button type="button" class="profile-tab" data-role="buyer">${esc(t('profiles_buyers'))}</button>
  </div>
  <div id="pfGrid"><p class="muted">${esc(t('loading'))}</p></div>`;
  let all = [];
  try {
    const res = await api('/api/profiles');
    all = res.profiles || [];
  } catch (e) {
    document.getElementById('pfGrid').innerHTML = `<p class="error">${esc(e.message)}</p>`;
    return;
  }
  let curQ = '', curRole = '';
  const render = () => {
    const q = curQ.toLowerCase();
    const items = all.filter((p) =>
      (!curRole || p.role === curRole) &&
      (!q || `${p.name || ''} ${p.title || ''} ${p.address || ''} ${p.company || ''}`.toLowerCase().includes(q)));
    document.getElementById('pfGrid').innerHTML = items.length
      ? `<div class="grid grid-3">${items.map((p) => `<a class="card profile-card" href="#/profile/${encodeURIComponent(p.id)}">
          ${profilePhotoHTML(p)}
          <h3>${esc(p.name || '')}${verifiedBadgesHTML(p)}</h3>
          ${p.title ? `<p class="profile-title">${esc(p.title)}</p>` : ''}
          <p>${roleBadge(p.role)}${p.company ? ` <span class="muted">· ${esc(p.company)}</span>` : ''}</p>
          ${p.address ? `<p class="muted small">${esc(p.address)}</p>` : ''}
        </a>`).join('')}</div>`
      : `<div class="empty">${esc(t('profiles_empty'))}</div>`;
  };
  document.getElementById('pfSearch').addEventListener('input', (e) => { curQ = e.target.value.trim(); render(); });
  document.querySelectorAll('.profile-tab').forEach((b) => b.addEventListener('click', () => {
    curRole = b.dataset.role;
    document.querySelectorAll('.profile-tab').forEach((x) => x.classList.toggle('active', x === b));
    render();
  }));
  render();
}

/* ---------- Owner panel ---------- */
async function viewOwner() {
  if (!user || !user.is_owner) {
    app.innerHTML = `<div class="narrow"><h1>${esc(t('owner_title'))}</h1><div class="empty">${esc(t('owner_only'))}</div></div>`;
    return;
  }
  app.innerHTML = `<h1>${esc(t('owner_title'))}</h1><div id="ovBox"><p class="muted">${esc(t('loading'))}</p></div>
  <div class="section"><h2>${esc(t('owner_pending'))}</h2><div id="ovPending"></div></div>
  <div class="section"><h2>${esc(t('owner_bookings'))}</h2><div id="ovBookings"></div></div>
  <div class="section"><h2>${esc(t('owner_packs'))}</h2><div id="ovPacks"></div></div>
  <div class="section"><h2>${esc(t('owner_users'))}</h2><p class="muted small">${esc(t('owner_manual_note'))}</p><div id="ovUsers"></div></div>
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
    const waitingN = typeof lc === 'number' ? (o.pending ?? '—') : (lc.pending ?? '—');
    const liveN = typeof lc === 'number' ? '—' : (lc.approved ?? '—');
    const payWaitingN = typeof bc === 'number' ? '—' : (bc.payment_submitted ?? '—');
    const confirmedN = typeof bc === 'number' ? '—' : (bc.confirmed ?? '—');
    document.getElementById('ovBox').innerHTML = `<div class="stat-grid">
      <div class="stat-card"><div class="stat-num">${esc(waitingN)}</div><p class="stat-label">${esc(t('ov_waiting'))}</p></div>
      <div class="stat-card"><div class="stat-num">${esc(liveN)}</div><p class="stat-label">${esc(t('ov_live'))}</p></div>
      <div class="stat-card"><div class="stat-num">${esc(payWaitingN)}</div><p class="stat-label">${esc(t('ov_pay_waiting'))}</p></div>
      <div class="stat-card"><div class="stat-num">${esc(confirmedN)}</div><p class="stat-label">${esc(t('ov_confirmed'))}</p></div>
    </div>`;
  } catch (e) { document.getElementById('ovBox').innerHTML = `<p class="error">${esc(e.message)}</p>`; }

  try {
    const res = await api('/api/admin/overview');
    const pending = res.pending_listings || res.pending_listings_list || res.pending || [];
    const box = document.getElementById('ovPending');
    if (!Array.isArray(pending) || !pending.length) {
      box.innerHTML = `<p class="muted">${esc(t('owner_no_pending'))}</p>`;
    } else {
      box.innerHTML = pending.map((l) => `<article class="owner-row"><h3>${esc(l.title)}</h3>
        <p class="muted">${esc(l.description || '')} — ${esc(catName(l.category))}</p>
        <div class="owner-actions">
          <button class="btn btn-sm btn-primary" data-approve="${l.id}">${esc(t('approve'))}</button>
          <button class="btn btn-sm btn-ghost" data-reject="${l.id}">${esc(t('reject'))}</button>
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
    box.innerHTML = items.length ? items.map((b) => {
      const st = b.payment_status || b.status || '';
      return `<article class="owner-row">
        <p><span class="mono">${esc(b.meeting_code || b.code || '')}</span> ${bookingStatusBadge(b)}</p>
        <p class="muted small">${esc(b.kind || '')} · ${esc(t('price'))}: ${esc(money(b.fee_cents))}${b.transaction_id ? ` · ${esc(t('txn_label'))}: <span class="mono">${esc(b.transaction_id)}</span>` : ''}</p>
        <div class="owner-actions">
          ${st === 'payment_submitted' ? `<button class="btn btn-sm btn-primary" data-confirm="${b.id}">${esc(t('confirm_pay'))}</button>` : ''}
          ${(st === 'pending_payment' || st === 'payment_submitted') ? `<button class="btn btn-sm btn-ghost" data-decline="${b.id}">${esc(t('reject'))}</button>` : ''}
        </div></article>`;
    }).join('')
      : `<p class="muted">${esc(t('owner_no_bookings'))}</p>`;
    box.querySelectorAll('[data-confirm]').forEach((b) => b.addEventListener('click', async () => {
      await api(`/api/bookings/${b.dataset.confirm}/confirm-payment`, { method: 'POST' }); toast(t('st_confirmed')); route();
    }));
    box.querySelectorAll('[data-decline]').forEach((b) => b.addEventListener('click', async () => {
      await api(`/api/bookings/${b.dataset.decline}/decline`, { method: 'POST' }); toast(t('reject')); route();
    }));
  } catch (e) { document.getElementById('ovBookings').innerHTML = `<p class="error">${esc(e.message)}</p>`; }

  try {
    const res = await api('/api/admin/overview');
    const items = res.packs_awaiting_confirmation || [];
    const box = document.getElementById('ovPacks');
    box.innerHTML = items.length ? items.map((p) => `<article class="owner-row">
      <p><strong>${esc(t('pack_title'))} #${esc(p.id)}</strong> · ${esc(money(p.fee_cents))} · ${esc(t('st_submitted'))}</p>
      <p class="muted small">${esc(t('txn_label'))}: <span class="mono">${esc(p.transaction_id || '—')}</span></p>
      <div class="owner-actions">
        <button class="btn btn-sm btn-primary" data-pack-confirm="${p.id}">${esc(t('confirm_pay'))}</button>
        <button class="btn btn-sm btn-ghost" data-pack-reject="${p.id}">${esc(t('reject'))}</button>
      </div></article>`).join('')
      : `<p class="muted">${esc(t('owner_no_packs'))}</p>`;
    box.querySelectorAll('[data-pack-confirm]').forEach((b) => b.addEventListener('click', async () => {
      await api(`/api/message-packs/${b.dataset.packConfirm}/confirm-payment`, { method: 'POST' }); toast(t('st_confirmed')); route();
    }));
    box.querySelectorAll('[data-pack-reject]').forEach((b) => b.addEventListener('click', async () => {
      await api(`/api/message-packs/${b.dataset.packReject}/decline`, { method: 'POST' }); toast(t('reject')); route();
    }));
  } catch (e) { document.getElementById('ovPacks').innerHTML = `<p class="error">${esc(e.message)}</p>`; }

  // C1: owner manual verification — list users with Verify email/phone
  // buttons, so nobody stays blocked while automatic verification is
  // still being set up.
  async function loadOwnerUsers() {
    const box = document.getElementById('ovUsers');
    try {
      const res = await api('/api/admin/users');
      const items = res.users || [];
      if (!items.length) { box.innerHTML = `<p class="muted">${esc(t('owner_no_users'))}</p>`; return; }
      box.innerHTML = items.map((u) => `<article class="owner-row">
        <p><strong>${esc(u.name || '')}</strong> <span class="muted small">${esc(u.email || '')} · ${esc(u.role || '')}</span>${verifiedBadgesHTML(u)}</p>
        <div class="owner-actions">
          ${u.email_verified ? '' : `<button class="btn btn-sm btn-primary" data-verify-email="${u.id}">${esc(t('owner_verify_email'))}</button>`}
          ${u.phone_verified ? '' : `<button class="btn btn-sm btn-primary" data-verify-phone="${u.id}">${esc(t('owner_verify_phone'))}</button>`}
        </div></article>`).join('');
      box.querySelectorAll('[data-verify-email]').forEach((b) => b.addEventListener('click', async () => {
        await api(`/api/admin/users/${b.dataset.verifyEmail}/verify`, { method: 'POST', body: JSON.stringify({ email: true }) });
        toast(t('owner_user_verified')); loadOwnerUsers();
      }));
      box.querySelectorAll('[data-verify-phone]').forEach((b) => b.addEventListener('click', async () => {
        await api(`/api/admin/users/${b.dataset.verifyPhone}/verify`, { method: 'POST', body: JSON.stringify({ phone: true }) });
        toast(t('owner_user_verified')); loadOwnerUsers();
      }));
    } catch (e) { box.innerHTML = `<p class="error">${esc(e.message)}</p>`; }
  }
  await loadOwnerUsers();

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
      updateFooterSupport();
    } catch (err) { toast(err.message); }
  });
}

/* ---------- Deal room ---------- */
function viewDealHome() {
  app.innerHTML = `<div class="wide3"><h1>${esc(t('deal_title'))}</h1>
  <p class="muted">${esc(t('deal_code_hint'))}</p>
  <div class="code-entry">
    <input id="dealCode" type="text" placeholder="MTG-XXXXXX" autocomplete="off">
    <button class="btn btn-primary" id="dealOpen">${esc(t('deal_open'))}</button>
  </div>
  <p><a class="btn btn-ghost" href="#/market">${esc(t('back_market'))}</a></p></div>`;
  const open = () => {
    const code = document.getElementById('dealCode').value.trim();
    if (!code) return;
    location.hash = '#/deal/' + encodeURIComponent(code.toUpperCase());
  };
  document.getElementById('dealOpen').addEventListener('click', open);
  document.getElementById('dealCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
}

async function viewDeal(code) {
  if (!code) { viewDealHome(); return; }
  app.innerHTML = `<div class="wide3"><h1>${esc(t('deal_title'))} — <span class="mono">${esc(code)}</span></h1>
  <div id="dealBox"><p class="muted">${esc(t('loading'))}</p></div></div>`;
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
         <div class="video-stage"><video class="remote" disabled></video></div>
         <div class="video-controls"><button class="btn btn-primary" disabled>${esc(t('deal_start_video'))}</button></div>
         <div class="chat-card"><div class="chat-log" id="chatLog"></div>
         <form class="chat-form" onsubmit="return false">
           <input id="chatInput" type="text" placeholder="${esc(t('deal_chat_ph'))}" disabled>
           <button class="btn btn-primary" type="submit" disabled>${esc(t('deal_send'))}</button>
         </form></div>
         <p><a class="btn btn-ghost" href="#/market">${esc(t('back_market'))}</a></p>`
      : `<p class="error">${esc(e.message)}</p>`;
    return;
  }
  const confirmed = (booking.payment_status || booking.status) === 'confirmed';
  app.querySelector('#dealBox').innerHTML = `
    <p>${bookingStatusBadge(booking)} <span class="muted">${esc(booking.kind || '')} · ${esc((roomListing && roomListing.title) || booking.listing_title || '')}</span></p>
    <p id="msgsLine"></p>
    <div id="packArea"></div>
    ${confirmed ? '' : `<div class="locked-note"><strong>${esc(t('deal_locked'))}</strong></div>`}
    <div class="video-stage">
      <video id="remoteVideo" class="remote" autoplay playsinline></video>
      <div class="video-local"><video id="localVideo" autoplay muted playsinline></video></div>
    </div>
    <div class="video-controls">
      <button id="videoBtn" class="btn btn-primary" ${confirmed ? '' : 'disabled'}>${esc(t('deal_start_video'))}</button>
      <button id="muteBtn" class="btn btn-ghost" disabled>${esc(t('deal_mute'))}</button>
      <button id="camBtn" class="btn btn-ghost" disabled>${esc(t('deal_cam_off'))}</button>
      <button id="endBtn" class="btn btn-danger hidden">${esc(t('deal_end'))}</button>
    </div>
    <div class="chat-card">
      <div class="chat-log" id="chatLog"></div>
      <form class="chat-form" id="chatForm">
        <input id="chatInput" type="text" placeholder="${esc(t('deal_chat_ph'))}" ${confirmed ? '' : 'disabled'}>
        <button class="btn btn-primary" type="submit" ${confirmed ? '' : 'disabled'}>${esc(t('deal_send'))}</button>
      </form>
    </div>`;
  if (!confirmed) return;

  // --- Chat message packs ($2 = 5 messages, chat rooms only) ---
  let packs = roomPacks;
  let packPayment = roomPackPayment;
  let remaining = booking.messages_remaining; // null for video (unlimited)
  const isBuyer = user && booking.buyer_id === user.id;

  function msgsLineHTML() {
    if (booking.kind !== 'chat') return `<span class="badge badge-live">${esc(t('msgs_unlimited'))}</span>`;
    // m2 fix: show remaining against the booking's real allowance (which
    // grows with every bought pack), not a hardcoded / 5.
    const allowance = booking.messages_allowance ?? 0;
    return `<span class="badge badge-plain">${esc(t('msgs_left'))}: <strong>${esc(remaining ?? 0)}</strong> / ${esc(allowance)}</span>`;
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

  // M3 fix: if the camera/microphone cannot be opened, tear the peer
  // connection down and return null — the caller must NOT switch to the
  // "in call" UI (Mute/Camera would be enabled with no media at all).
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
    } catch (e) {
      toast(t('deal_no_cam'));
      try { pc.close(); } catch (_) { /* already closed */ }
      pc = null;
      localStream = null;
      return null;
    }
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
        if (!p) return; // no camera/mic — cannot answer the call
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
  let muted = false, camOff = false;
  const videoBtn = document.getElementById('videoBtn');
  const muteBtn = document.getElementById('muteBtn');
  const camBtn = document.getElementById('camBtn');
  const endBtn = document.getElementById('endBtn');
  function setCallUI(on) {
    videoOn = on;
    videoBtn.classList.toggle('hidden', on);
    endBtn.classList.toggle('hidden', !on);
    muteBtn.disabled = !on;
    camBtn.disabled = !on;
    if (!on) {
      document.getElementById('localVideo').srcObject = null;
      document.getElementById('remoteVideo').srcObject = null;
      muted = false; camOff = false;
      muteBtn.textContent = t('deal_mute');
      camBtn.textContent = t('deal_cam_off');
    }
  }
  muteBtn.addEventListener('click', () => {
    if (!localStream) return;
    muted = !muted;
    localStream.getAudioTracks().forEach((tr) => { tr.enabled = !muted; });
    muteBtn.textContent = muted ? t('deal_unmute') : t('deal_mute');
  });
  camBtn.addEventListener('click', () => {
    if (!localStream) return;
    camOff = !camOff;
    localStream.getVideoTracks().forEach((tr) => { tr.enabled = !camOff; });
    camBtn.textContent = camOff ? t('deal_cam_on') : t('deal_cam_off');
  });
  videoBtn.addEventListener('click', async () => {
    videoBtn.disabled = true;
    try {
      const p = await ensurePC();
      if (!p) return; // camera/mic unavailable — stay on "Start video call"
      const offer = await p.createOffer();
      await p.setLocalDescription(offer);
      await sendSignal('offer', p.localDescription);
      setCallUI(true);
    } catch (e) { toast(e.message); }
    finally { videoBtn.disabled = false; }
  });
  endBtn.addEventListener('click', () => {
    stopRoom();
    setCallUI(false);
    roomTimers.push(setInterval(pollMsgs, 2000));
    roomTimers.push(setInterval(pollSignals, 2000));
  });
}

/* ---------- Router ---------- */
function route() {
  stopRoom();
  const raw = location.hash.replace(/^#\/?/, '');
  const [pathPart] = raw.split('?');
  const parts = pathPart.split('/').filter(Boolean);
  const page = parts[0] || '';
  currentRoute = page;
  const isActive = (nav) => {
    if (nav === 'home') return page === '';
    if (nav === 'book') return page === 'bookings';
    return nav === page;
  };
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', isActive(a.dataset.nav)));
  document.querySelectorAll('[data-tab]').forEach((a) => a.classList.toggle('active', isActive(a.dataset.tab)));
  window.scrollTo(0, 0);
  if (page === 'market') viewMarket();
  else if (page === 'bookings') viewBookings();
  else if (page === '') viewHome();
  else if (page === 'post') viewPost();
  else if (page === 'my-posts') viewMyPosts();
  else if (page === 'my-profile') viewMyProfile();
  else if (page === 'profiles') viewProfiles();
  else if (page === 'profile') viewProfile(parts[1] || '');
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
  try { appConfig = await api('/api/config'); } catch (e) { appConfig = null; }
  updateFooterSupport();
  await refreshMe();
  document.getElementById('langToggle').addEventListener('click', () => {
    lang = lang === 'bn' ? 'en' : 'bn';
    localStorage.setItem(LS_LANG, lang);
    applyLang();
  });
  document.getElementById('ownerBtn').addEventListener('click', () => { location.hash = '#/owner'; });
  document.getElementById('ownerTab').addEventListener('click', () => { location.hash = '#/owner'; });
  document.getElementById('userChip').addEventListener('click', () => { location.hash = '#/my-profile'; });
  document.getElementById('loginBtn').addEventListener('click', () => openAuth('login'));
  document.getElementById('signupBtn').addEventListener('click', () => openAuth('signup'));
  document.getElementById('logoutBtn').addEventListener('click', doLogout);
  document.getElementById('authClose').addEventListener('click', closeAuthModal);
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
      closeAuthModal();
      updateHeader(); route();
    } catch (err) { errEl.textContent = err.message; errEl.classList.remove('hidden'); }
  });
  document.getElementById('authModal').addEventListener('click', (e) => {
    if (e.target.id === 'authModal') closeAuthModal();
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
  document.documentElement.classList.toggle('bn', lang === 'bn');
  document.getElementById('langToggle').textContent = lang === 'bn' ? 'English' : 'বাংলা';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  updateFooterSupport();
  syncAuthTabs();
}

init();
