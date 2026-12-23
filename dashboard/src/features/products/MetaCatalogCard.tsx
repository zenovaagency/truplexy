import { useState } from 'react';
import { AlertTriangle, Link2, Unlink } from 'lucide-react';
import { hasCode, isApiError } from '@/lib/api/client';
import { useConnectMetaCatalog, useDisconnectMetaCatalog, useMetaCatalog } from '@/lib/api/endpoints/products';
import { formatNumber, formatRelative } from '@/lib/format';
import { useScopeCtx } from '@/lib/session/scope-context';
import { Button, Callout, Card, Dialog, Field, Input, useConfirm } from '@/components/ui';

/**
 * The bot's Meta product catalog (Facebook and Instagram shops), searched live as customers ask. Hidden when the
 * server can't connect one.
 */
export function MetaCatalogCard() {
  const { can } = useScopeCtx();
  const q = useMetaCatalog();
  const disconnect = useDisconnectMetaCatalog();
  const confirm = useConfirm();
  const [asking, setAsking] = useState(false);
  const writable = can('integrations.write');
  const m = q.data;
  if (!m || (!m.connected && (!m.available || !writable))) return null;

  const remove = () =>
    confirm({
      title: 'Disconnect this catalog?',
      description: 'The assistant stops searching it with the next message. Nothing changes in Meta.',
      confirmLabel: 'Disconnect',
      tone: 'danger',
      onConfirm: () => disconnect.mutateAsync(),
    });

  return (
    <>
      <Card
        title="Meta catalog"
        description={
          m.connected
            ? `${m.name || m.catalog_id}${m.product_count ? ` · ${formatNumber(m.product_count)} products` : ''}${m.connected_at ? ` · connected ${formatRelative(m.connected_at)}` : ''}. Searched live when a customer asks for a product.`
            : 'Sell on Facebook or Instagram? Connect your catalog and the assistant searches it live. Nothing is copied here.'
        }
        actions={
          writable &&
          (m.connected ? (
            <Button size="sm" variant="ghost" leading={<Unlink />} onClick={() => void remove()}>
              Disconnect
            </Button>
          ) : (
            <Button size="sm" leading={<Link2 />} onClick={() => setAsking(true)}>
              Connect
            </Button>
          ))
        }
      />
      {asking && <ConnectDialog onClose={() => setAsking(false)} />}
    </>
  );
}

function ConnectDialog({ onClose }: { onClose: () => void }) {
  const connect = useConnectMetaCatalog();
  const [id, setId] = useState('');
  const [token, setToken] = useState('');
  const [secret, setSecret] = useState('');
  const ok = /^\d{5,25}$/.test(id.trim()) && token.trim().length >= 20;
  const error = connect.error;
  const save = () => {
    if (!ok || connect.isPending) return;
    connect.mutate({ catalog_id: id.trim(), access_token: token.trim(), ...(secret.trim() && { app_secret: secret.trim() }) }, { onSuccess: onClose });
  };
  return (
    <Dialog
      open
      onOpenChange={(o) => !o && !connect.isPending && onClose()}
      size="md"
      title="Connect a Meta catalog"
      description="Truplexy only reads products. The token is stored encrypted and never shown again."
      footer={
        <>
          <Button variant="ghost" disabled={connect.isPending} onClick={onClose}>
            Cancel
          </Button>
          <Button variant="accent" loading={connect.isPending} disabled={!ok} onClick={save}>
            Connect catalog
          </Button>
        </>
      }
    >
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        {error && (
          <Callout
            tone="danger"
            icon={<AlertTriangle />}
            title={hasCode(error, 'CONNECT_UNAVAILABLE') ? "Meta catalogs aren't set up on this server yet." : isApiError(error) ? error.message : 'The catalog could not be connected.'}
          />
        )}
        <Field label="Catalog ID" hint="In Meta Commerce Manager, open the catalog and copy the ID under Settings.">
          <Input value={id} autoFocus inputMode="numeric" maxLength={25} onChange={(e) => setId(e.target.value)} placeholder="1234567890123456" />
        </Field>
        <Field label="Access token" hint="In Business settings → System users, give a system user the catalog, then generate a token with catalog_management that doesn't expire.">
          <Input type="password" autoComplete="off" value={token} maxLength={1000} onChange={(e) => setToken(e.target.value)} />
        </Field>
        <Field label="App secret (optional)" hint="Only if your Meta app requires proof of the app secret.">
          <Input type="password" autoComplete="off" value={secret} maxLength={200} onChange={(e) => setSecret(e.target.value)} />
        </Field>
        <button type="submit" hidden />
      </form>
    </Dialog>
  );
}
