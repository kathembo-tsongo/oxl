-- Richmond's feedback (OXL Trade Feedback, Dec 2026): the finance list was not complete, "Other" sent people to the purpose box,
-- and requests did not carry the details a lender needs (for example a confirmed order from a buyer).
-- 1. More kinds of finance. 2. "Other" is described in its own field. 3. The order behind the request is recorded.

alter table public.finance_requests drop constraint if exists finance_type_ok;
alter table public.finance_requests add constraint finance_type_ok check (finance_type is null or finance_type in (
  'working_capital','pre_export','pre_shipment_export','purchase_order','inventory_warehouse',
  'letter_of_credit','sblc','bank_guarantee','documentary_collection',
  'invoice','post_shipment','supply_chain_finance','forfaiting',
  'trade_credit_insurance','equipment','other'));

alter table public.finance_requests
  add column if not exists finance_type_other text,
  add column if not exists order_confirmed    boolean,
  add column if not exists order_details      text;

-- NOT VALID: older requests are left as they are; the rules apply to every new request and every change
alter table public.finance_requests drop constraint if exists finance_other_described;
alter table public.finance_requests add constraint finance_other_described
  check (finance_type is distinct from 'other' or nullif(btrim(finance_type_other), '') is not null) not valid;
alter table public.finance_requests drop constraint if exists finance_order_described;
alter table public.finance_requests add constraint finance_order_described
  check (order_confirmed is distinct from true or char_length(btrim(coalesce(order_details, ''))) >= 10) not valid;
