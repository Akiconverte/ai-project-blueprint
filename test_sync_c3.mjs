async function testSyncC3() {
  const url = "https://flowaki.lovable.app/api/sync?email=miguelmachadolexenergia@gmail.com&slot=C3";
  const res = await fetch(url);
  const data = await res.json();
  console.log("Status:", res.status);
  console.log("Active Slot:", data.active_slot);
  console.log("Available Slots:", data.available_slots);
  console.log("Cookies Count:", data.cookies?.length);
  console.log("Cookies:", data.cookies);
}

testSyncC3();
