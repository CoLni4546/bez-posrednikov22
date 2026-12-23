"use client";
import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import L from "leaflet";
import "leaflet.markercluster";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

function ClusterLayer({ listings, onMarkerClick, onVisibleChange, onClusterClick }: any) {
  const map = useMap();
  const clusterRef = useRef<any>(null);

  useEffect(() => {
    setTimeout(() => map.invalidateSize(), 100);
    const handleResize = () => map.invalidateSize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [map]);

  useEffect(() => {
    const markerClusterGroup = (L as any).markerClusterGroup;
    if (typeof markerClusterGroup !== "function") return;

    if (clusterRef.current) map.removeLayer(clusterRef.current);

    const mcg = markerClusterGroup({
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
      spiderfyOnMaxZoom: true,
      maxClusterRadius: 60,
      iconCreateFunction: (cluster: any) => {
        const count = cluster.getChildCount();
        const size = count > 50 ? 48 : count > 10 ? 40 : 32;
        return L.divIcon({
          html: `<div style="
            background-color: #3883e9; color: white; border-radius: 50%;
            width: ${size}px; height: ${size}px;
            display: flex; align-items: center; justify-content: center;
            font-weight: bold; font-size: ${size / 2.5}px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3); border: 2px solid white;
          ">${count}</div>`,
          className: "",
          iconSize: [size, size],
        });
      },
    });

    listings.forEach((item: any) => {
      if (item.lat && item.lng) {
        const marker = L.marker([Number(item.lat), Number(item.lng)], { id: item.id } as any);
        marker.bindPopup(`
          <div style="min-width:150px">
            <b>${item.title}</b><br/>${item.price} ₽<br/>${item.address}
          </div>
        `);
        marker.on("click", () => onMarkerClick(item.id));
        mcg.addLayer(marker);
      }
    });

    mcg.on("clusterclick", (e: any) => {
      const markers = e.layer.getAllChildMarkers();
      const ids = markers.map((m: any) => m.options.id).filter(Boolean);
      const clusterListings = listings.filter((l: any) => ids.includes(l.id));
      if (onClusterClick) onClusterClick(clusterListings);
    });

    map.addLayer(mcg);
    clusterRef.current = mcg;

    const updateVisible = () => {
      const bounds = map.getBounds();
      const visible = listings.filter((item: any) => {
        if (!item.lat || !item.lng) return false;
        return bounds.contains([Number(item.lat), Number(item.lng)]);
      });
      onVisibleChange(visible);
    };

    map.on("moveend", updateVisible);
    map.on("zoomend", updateVisible);
    setTimeout(updateVisible, 200);

    return () => {
      map.off("moveend", updateVisible);
      map.off("zoomend", updateVisible);
      if (clusterRef.current) map.removeLayer(clusterRef.current);
    };
  }, [listings, map, onMarkerClick, onVisibleChange, onClusterClick]);

  return null;
}

export default function MapComponent({ listings, onMarkerClick, onVisibleChange, onClusterClick }: any) {
  const defaultCenter: [number, number] = [53.348, 83.779];

  return (
    <MapContainer 
      center={defaultCenter} 
      zoom={12} 
      style={{ height: "100%", width: "100%", minHeight: "300px" }}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      <ClusterLayer 
        listings={listings} 
        onMarkerClick={onMarkerClick} 
        onVisibleChange={onVisibleChange}
        onClusterClick={onClusterClick}
      />
    </MapContainer>
  );
}