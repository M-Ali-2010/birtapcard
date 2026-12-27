-- Payment receipts used to store the Telegram file link, and that link contains the bot token.
-- The app now keeps only receipt_file_id. This removes the links that are already saved.
-- Safe to run more than once. After it, issue a new token in BotFather: the old one has been exposed.

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'payment_receipts' and column_name = 'receipt_url'
  ) then
    update public.payment_receipts set receipt_url = null where receipt_url like '%/file/bot%';
  end if;
end $$;
