# Avisos de Kaizen

Servicio gratuito (Cloudflare Workers) que manda una notificación al teléfono de bodega cuando un local hace un pedido.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/joswe3333/publico/tree/main/avisos)

No necesita claves: crea las suyas la primera vez que se usa y las guarda en su propia base. Los permisos los decide Firebase con las mismas reglas de la app:

- Solo la cuenta de la empresa y las personas de bodega pueden activar avisos.
- El texto del aviso sale del pedido guardado en Firestore, no de lo que mande el teléfono.
- Cada pedido se avisa una sola vez.
