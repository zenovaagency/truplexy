# Truplexy — Tools, Catalog and Customers

## What are custom tools?
Custom tools let the assistant look things up or act in your own systems. A tool is an HTTP API call with parameters the assistant fills in. Developers add them in the dashboard under Tools. Custom tools are on every plan.

## How many tool calls can one reply make?
A reply can make at most 4 rounds of up to 5 tool calls. Each call has a 10-second timeout.

## What built-in tools are there?
Read-only tools for Shopify and WooCommerce: product search on both, and order status on WooCommerce. Order status on Shopify is coming soon. They only appear under Tools when the store is connected. Order status is off until you turn it on. Product suggestions are on by themselves and need no tool.

## Can the assistant suggest products?
Yes. When a customer asks for a product, a gift or something within a budget, the assistant searches your connected Shopify or WooCommerce store, Meta catalog, product catalog and website, and suggests up to five products. In the website chat each one is a card with its picture, price, stock and link. Prices and pictures come from your store, not from the AI. You can turn it off under Tools with the "Suggest products" switch.

## Can customers search with a photo?
Yes. On the website chat, the WordPress plugin and the Shopify store chat, a customer can send a photo and the assistant looks for that product, or something similar, in your store. Photos sent on WhatsApp, Messenger and Instagram work too. It is included on every plan.

## Does the assistant have web search?
Web search for the AI agent is listed on the pricing page for Pro and Enterprise. Check https://truplexy.com/pricing for the current plan listing. When it is on, the assistant searches the web only where its knowledge base lacks a confident answer, and queries are scrubbed of emails, IP addresses and long numbers.

## What is the product catalog?
Products hold names, prices and stock. You can import them from your shop's address, a CSV, a document or a single page. The assistant searches active products by itself when a customer asks.

## How do I import my whole store?
In the dashboard open Products → Import → From a store and enter your shop's address. Truplexy reads up to 1,000 products with pictures, prices and links, and you review them before anything is saved. It works with Shopify, WooCommerce and most custom shops whose pages carry product data. When the assistant suggests an imported product, it checks the product's page again for the current price and stock.

## Can I use my Facebook or Instagram shop catalog?
Yes. Under Products, connect your Meta catalog with its catalog ID and a system user's access token. The assistant searches it live, and nothing is copied.

## What are queries?
Queries are structured requests, such as payments or deliveries, with their own forms and statuses. The assistant can open a query for a customer and report that customer's own query status. It never shows another customer's.

## How does Truplexy handle customers?
Each customer has one history across channels, with multiple contacts such as email or phone. The same person writing on Instagram and by email is matched through their contacts.

## What are properties?
Properties are custom fields on customers, set under Settings → Properties. A property can be marked sensitive, which hides it from read-only teammates and from the assistant.

## Can the assistant see order details for anyone who asks?
No. Order lookups work on WooCommerce for signed-in customers, with the permissions you approved when you connected the store.
