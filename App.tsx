import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import HomeScreen from './src/screens/HomeScreen';
import ScanScreen from './src/screens/ScanScreen';
import DishScreen from './src/screens/DishScreen';
import { colors } from './src/theme';

type Route = { name: 'home' } | { name: 'scan'; photoUri: string } | { name: 'dish'; dish: string };

export default function App() {
  const [stack, setStack] = useState<Route[]>([{ name: 'home' }]);
  const [history, setHistory] = useState<string[]>([]);
  const route = stack[stack.length - 1];

  const push = (r: Route) => setStack((s) => [...s, r]);
  const pop = () => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));

  // Android geri tuşu
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 1) {
        pop();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack.length]);

  const remember = (dish: string) =>
    setHistory((h) => [dish, ...h.filter((x) => x.toLowerCase() !== dish.toLowerCase())].slice(0, 8));

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      {route.name === 'home' && (
        <HomeScreen
          history={history}
          onSearch={(dish) => push({ name: 'dish', dish })}
          onPhoto={(photoUri) => push({ name: 'scan', photoUri })}
        />
      )}
      {route.name === 'scan' && (
        <ScanScreen photoUri={route.photoUri} onBack={pop} onSelect={(dish) => push({ name: 'dish', dish })} />
      )}
      {route.name === 'dish' && (
        <DishScreen key={route.dish} name={route.dish} onBack={pop} onFound={remember} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
});
