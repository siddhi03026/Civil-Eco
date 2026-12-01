import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { apiRequest } from "@/lib/api";
import { getToken } from "@/lib/auth-store";
import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { toast } from "sonner";

export const Route = createFileRoute("/worker/map")({
  component: WorkerMapPage,
});

interface MarkerData {
  _id: string;
  trackingId?: string;
  title?: string;
  city?: string;
  latitude: number;
  longitude: number;
  severity: "high" | "medium" | "low";
  status: string;
}

function WorkerMapPage() {
  const [markers, setMarkers] = useState<MarkerData[]>([]);
  const [L, setL] = useState<any>(null);

  useEffect(() => {
    import("leaflet").then((leaflet) => {
      // @ts-ignore
      delete leaflet.Icon.Default.prototype._getIconUrl;
      leaflet.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });
      setL(leaflet);
    });

    const token = getToken();
    if (!token) return;
    apiRequest<{ markers: MarkerData[] }>("/issues/map", { token })
      .then((res) => setMarkers(res.markers || []))
      .catch((err) => toast.error(err instanceof Error ? err.message : "Failed to load task map"));
  }, []);

  const getIcon = (severity: string) => {
    if (!L) return undefined;
    const color = severity === "high" ? "#ef4444" : severity === "medium" ? "#f59e0b" : "#22c55e";
    return L.divIcon({
      className: "custom-div-icon",
      html: `<div style="background-color: ${color}; width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 4px rgba(0,0,0,0.4);"></div>`,
      iconSize: [14, 14],
      iconAnchor: [7, 7],
    });
  };

  if (!L) {
    return <div className="h-[550px] flex items-center justify-center bg-muted rounded-2xl">Loading Map...</div>;
  }

  const center: [number, number] =
    markers.length > 0 ? [markers[0].latitude, markers[0].longitude] : [22.7196, 75.8577];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">Assigned Task Map</h1>
        <p className="text-muted-foreground mt-1">Locations of environmental issues assigned to you.</p>
      </div>
      <Card className="overflow-hidden shadow-card h-[580px] border-none">
        <MapContainer center={center} zoom={markers.length > 0 ? 11 : 5} style={{ height: "100%", width: "100%" }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {markers.map((m) => (
            <Marker key={m._id} position={[m.latitude, m.longitude]} icon={getIcon(m.severity)}>
              <Popup>
                <div className="p-1 text-xs space-y-1">
                  <div className="font-mono font-semibold text-primary">{m.trackingId}</div>
                  <div className="font-bold">{m.title}</div>
                  <div>City: {m.city || "-"}</div>
                  <div className="capitalize">Status: {m.status}</div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </Card>
    </div>
  );
}
