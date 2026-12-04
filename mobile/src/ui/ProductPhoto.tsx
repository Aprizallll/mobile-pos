import { createContext, useContext, useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import type { Product } from '../data/shop';
import { green } from './tokens';

export const PhotoReader = createContext<(id: number) => Promise<string | null>>(async () => null);

export function ProductPhoto({
  product,
  name,
  draft,
  size = 52,
}: {
  product?: Product;
  name?: string;
  draft?: string | null;
  size?: number;
}) {
  const read = useContext(PhotoReader);
  const id = product?.id;
  const revision = product?.photoRevision;
  const key = id + ':' + revision;
  const [loaded, setLoaded] = useState<{ key: string; uri: string | null } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    if (draft === undefined && id && revision)
      void read(id)
        .then((uri) => {
          if (active) setLoaded({ key, uri });
        })
        .catch(() => {
          if (active) setLoaded(null);
        });
    return () => {
      active = false;
    };
  }, [id, revision, read, key, draft]);
  const uri = draft !== undefined ? draft : revision && loaded?.key === key ? loaded.uri : null;
  const initials = (name ?? product?.name ?? '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.slice(0, 1))
    .join('')
    .toUpperCase();
  const frame = {
    width: size,
    height: size,
    borderRadius: size > 70 ? 18 : 12,
    backgroundColor: '#E6EEDF',
  };
  if (uri && uri !== failed)
    return (
      <Image
        accessible={false}
        source={{ uri }}
        resizeMode="cover"
        style={frame}
        onError={() => setFailed(uri)}
      />
    );
  return (
    <View accessible={false} style={[frame, { alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ fontSize: size > 70 ? 26 : 16, color: green, fontWeight: '800' }}>
        {initials || '+'}
      </Text>
    </View>
  );
}
