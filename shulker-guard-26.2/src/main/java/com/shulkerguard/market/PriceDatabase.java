package com.shulkerguard.market;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.shulkerguard.ShulkerGuardClient;
import com.shulkerguard.config.ShulkerGuardConfig;
import com.shulkerguard.data.ShulkerInspection;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.Minecraft;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.world.item.ItemStack;

import java.io.IOException;
import java.io.Reader;
import java.io.Writer;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

public final class PriceDatabase {
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final Path DB_PATH = FabricLoader.getInstance()
            .getConfigDir()
            .resolve("shulkerguard_prices.json");

    private static final int MAX_RECENT_SAMPLES = 120;
    private static final int MAX_DAYS_HISTORY = 30;
    private static final long SAVE_DEBOUNCE_MS = 10_000L;

    public enum DealRating {
        LEARNING,
        PROFIT_FLIP,
        STEAL_DEAL,
        GOOD_DEAL,
        FAIR,
        OVERPRICED,
        WORSE_THAN_SHOP
    }

    public static final class DailyStat {
        public double min;
        public double max;
        public double sum;
        public int count;

        public DailyStat() {
        }

        public DailyStat(double firstPrice) {
            this.min = firstPrice;
            this.max = firstPrice;
            this.sum = firstPrice;
            this.count = 1;
        }

        public void record(double price) {
            this.min = Math.min(this.min, price);
            this.max = Math.max(this.max, price);
            this.sum += price;
            this.count++;
        }

        public double average() {
            return count == 0 ? 0 : sum / count;
        }
    }

    public static final class ShopPriceRecord {
        public String displayName = "";
        public double buyUnitPrice = -1;
        public double sellUnitPrice = -1;
        public long lastSeenMs = 0L;
    }

    public static final class ItemPriceRecord {
        public String displayName = "";
        public int totalSamples = 0;
        public long lastSeenMs = 0L;
        public List<Double> recentPrices = new ArrayList<>();
        public Map<String, DailyStat> dailyHistory = new LinkedHashMap<>();

        public void addObservation(double unitPrice, String label, String dayKey) {
            if (label != null && !label.isBlank()) this.displayName = label;
            this.totalSamples++;
            this.lastSeenMs = System.currentTimeMillis();

            this.recentPrices.add(unitPrice);
            while (this.recentPrices.size() > MAX_RECENT_SAMPLES) {
                this.recentPrices.remove(0);
            }

            DailyStat today = this.dailyHistory.get(dayKey);
            if (today == null) {
                this.dailyHistory.put(dayKey, new DailyStat(unitPrice));
                while (this.dailyHistory.size() > MAX_DAYS_HISTORY) {
                    String oldestKey = this.dailyHistory.keySet().iterator().next();
                    this.dailyHistory.remove(oldestKey);
                }
            } else {
                today.record(unitPrice);
            }
        }

        public double computeMedian() {
            if (recentPrices.isEmpty()) return 0;
            List<Double> sorted = new ArrayList<>(recentPrices);
            Collections.sort(sorted);
            int mid = sorted.size() / 2;
            if (sorted.size() % 2 == 0) {
                return (sorted.get(mid - 1) + sorted.get(mid)) / 2.0;
            }
            return sorted.get(mid);
        }

        public Double computeDailyTrendPercent() {
            if (dailyHistory.size() < 2) return null;
            List<DailyStat> stats = new ArrayList<>(dailyHistory.values());
            double prevAvg = stats.get(stats.size() - 2).average();
            if (prevAvg <= 0) return null;
            return ((stats.get(stats.size() - 1).average() - prevAvg) / prevAvg) * 100.0;
        }
    }

    public static final class ServerData {
        public Map<String, ItemPriceRecord> auctionItems = new HashMap<>();
        public Map<String, ShopPriceRecord> shopPrices = new HashMap<>();
    }

    public record PriceEvaluation(
            double listedPrice,
            double medianPrice,
            double shopBuyTotal,
            double shopSellTotal,
            double diffPercent,
            int totalSamples,
            int daysTracked,
            Double dailyTrendPercent,
            DealRating rating
    ) {
    }

    private static final class DatabaseRoot {
        public Map<String, ServerData> servers = new HashMap<>();
    }

    private static DatabaseRoot root = new DatabaseRoot();
    private static boolean dirty = false;
    private static long lastSaveMs = 0L;

    private PriceDatabase() {
    }

    public static void load() {
        if (!Files.exists(DB_PATH)) {
            root = new DatabaseRoot();
            return;
        }
        try (Reader reader = Files.newBufferedReader(DB_PATH)) {
            DatabaseRoot loaded = GSON.fromJson(reader, DatabaseRoot.class);
            root = (loaded != null && loaded.servers != null) ? loaded : new DatabaseRoot();
        } catch (IOException | RuntimeException e) {
            ShulkerGuardClient.LOGGER.warn("Failed to read shulkerguard_prices.json, starting fresh", e);
            root = new DatabaseRoot();
        }
    }

    public static void saveIfDirty(boolean force) {
        if (!dirty) return;
        long now = System.currentTimeMillis();
        if (!force && (now - lastSaveMs) < SAVE_DEBOUNCE_MS) return;

        try {
            Files.createDirectories(DB_PATH.getParent());
            try (Writer writer = Files.newBufferedWriter(DB_PATH)) {
                GSON.toJson(root, writer);
            }
            dirty = false;
            lastSaveMs = now;
        } catch (IOException e) {
            ShulkerGuardClient.LOGGER.warn("Failed to save shulkerguard_prices.json", e);
        }
    }

    public static String currentServerKey() {
        Minecraft mc = Minecraft.getInstance();
        if (mc.getCurrentServer() != null && mc.getCurrentServer().ip != null) {
            return mc.getCurrentServer().ip.toLowerCase(Locale.ROOT);
        }
        return "singleplayer";
    }

    public static String buildBaseShopKey(ItemStack stack) {
        return BuiltInRegistries.ITEM.getKey(stack.getItem()).toString();
    }

    public static String buildItemKey(ItemStack stack) {
        String baseId = buildBaseShopKey(stack);
        if (ShulkerInspection.isShulkerBox(stack)) {
            ShulkerInspection.InspectionResult inspection = ShulkerInspection.inspect(stack);
            if (!inspection.hasContainerComponent() || inspection.filledSlots() == 0) {
                return "shulker:empty";
            }
            if (inspection.isSuspicious()) {
                return "shulker:suspicious:" + inspection.filledSlots();
            }
            String label = AuctionLoreParser.stripFormatting(stack.getHoverName().getString())
                    .toLowerCase(Locale.ROOT)
                    .replaceAll("[^a-z0-9\\u0600-\\u06FF]+", "_")
                    .replaceAll("^_+|_+$", "");
            return "shulker:" + (label.isEmpty() ? "filled_" + inspection.filledSlots() : label);
        }
        return baseId + (stack.getCount() > 1 ? ":unit" : ":single");
    }

    public static void recordShopPrices(ItemStack stack, double totalBuyPrice, double totalSellPrice) {
        if (stack.isEmpty() || (totalBuyPrice <= 0 && totalSellPrice <= 0)) return;

        String serverKey = currentServerKey();
        String shopKey = buildBaseShopKey(stack);
        int count = Math.max(1, stack.getCount());

        ServerData serverData = root.servers.computeIfAbsent(serverKey, k -> new ServerData());
        ShopPriceRecord record = serverData.shopPrices.computeIfAbsent(shopKey, k -> new ShopPriceRecord());
        record.displayName = AuctionLoreParser.stripFormatting(stack.getHoverName().getString());
        if (totalBuyPrice > 0) record.buyUnitPrice = totalBuyPrice / count;
        if (totalSellPrice > 0) record.sellUnitPrice = totalSellPrice / count;
        record.lastSeenMs = System.currentTimeMillis();
        dirty = true;
    }

    public static void recordObservation(ItemStack stack, double totalPrice) {
        if (stack.isEmpty() || totalPrice <= 0) return;
        if (ShulkerInspection.isShulkerBox(stack) && ShulkerInspection.inspect(stack).isSuspicious()) {
            return;
        }

        String serverKey = currentServerKey();
        String itemKey = buildItemKey(stack);
        String dayKey = LocalDate.now().toString();
        double normalizedPrice = ShulkerInspection.isShulkerBox(stack)
                ? totalPrice
                : (totalPrice / Math.max(1, stack.getCount()));

        ServerData serverData = root.servers.computeIfAbsent(serverKey, k -> new ServerData());
        ItemPriceRecord record = serverData.auctionItems.computeIfAbsent(itemKey, k -> new ItemPriceRecord());
        String displayName = AuctionLoreParser.stripFormatting(stack.getHoverName().getString());
        record.addObservation(normalizedPrice, displayName, dayKey);
        dirty = true;
    }

    public static ShopPriceRecord getShopRecord(ItemStack stack) {
        ServerData serverData = root.servers.get(currentServerKey());
        if (serverData == null || serverData.shopPrices == null) return null;
        return serverData.shopPrices.get(buildBaseShopKey(stack));
    }

    public static PriceEvaluation evaluate(ItemStack stack, double listedTotalPrice) {
        if (stack.isEmpty() || listedTotalPrice <= 0) return null;

        ServerData serverData = root.servers.get(currentServerKey());
        int count = Math.max(1, stack.getCount());

        double shopBuyTotal = -1;
        double shopSellTotal = -1;
        if (serverData != null && serverData.shopPrices != null && !ShulkerInspection.isShulkerBox(stack)) {
            ShopPriceRecord shopRec = serverData.shopPrices.get(buildBaseShopKey(stack));
            if (shopRec != null) {
                if (shopRec.buyUnitPrice > 0) shopBuyTotal = shopRec.buyUnitPrice * count;
                if (shopRec.sellUnitPrice > 0) shopSellTotal = shopRec.sellUnitPrice * count;
            }
        }

        ItemPriceRecord ahRec = (serverData == null || serverData.auctionItems == null)
                ? null
                : serverData.auctionItems.get(buildItemKey(stack));
        int minSamples = Math.max(2, ShulkerGuardConfig.get().minSamplesBeforeRating);
        boolean hasAhStats = ahRec != null && ahRec.totalSamples >= minSamples;

        double comparableMedian = 0;
        double diffPercent = 0;
        int samples = ahRec == null ? 0 : ahRec.totalSamples;
        int days = ahRec == null ? 0 : ahRec.dailyHistory.size();
        Double dailyTrend = ahRec == null ? null : ahRec.computeDailyTrendPercent();

        if (hasAhStats) {
            double unitMedian = ahRec.computeMedian();
            comparableMedian = ShulkerInspection.isShulkerBox(stack) ? unitMedian : (unitMedian * count);
            if (comparableMedian > 0) {
                diffPercent = ((listedTotalPrice / comparableMedian) - 1.0) * 100.0;
            }
        }

        // Priority 1: Check official /shop buy/sell arbitrage immediately (even with 0 AH samples!)
        if (shopSellTotal > 0 && listedTotalPrice < shopSellTotal) {
            return new PriceEvaluation(
                    listedTotalPrice, comparableMedian, shopBuyTotal, shopSellTotal,
                    ((listedTotalPrice / shopSellTotal) - 1.0) * 100.0,
                    samples, days, dailyTrend, DealRating.PROFIT_FLIP
            );
        }
        if (shopBuyTotal > 0 && listedTotalPrice > shopBuyTotal) {
            return new PriceEvaluation(
                    listedTotalPrice, comparableMedian, shopBuyTotal, shopSellTotal,
                    ((listedTotalPrice / shopBuyTotal) - 1.0) * 100.0,
                    samples, days, dailyTrend, DealRating.WORSE_THAN_SHOP
            );
        }

        // Priority 2: Use learned AH median when enough samples exist
        if (hasAhStats && comparableMedian > 0) {
            double ratio = listedTotalPrice / comparableMedian;
            DealRating rating;
            if (ratio <= 0.75) {
                rating = DealRating.STEAL_DEAL;
            } else if (ratio <= 0.88) {
                rating = DealRating.GOOD_DEAL;
            } else if (ratio <= 1.15) {
                rating = DealRating.FAIR;
            } else {
                rating = DealRating.OVERPRICED;
            }
            return new PriceEvaluation(
                    listedTotalPrice, comparableMedian, shopBuyTotal, shopSellTotal,
                    diffPercent, samples, days, dailyTrend, rating
            );
        }

        return new PriceEvaluation(
                listedTotalPrice, 0, shopBuyTotal, shopSellTotal,
                0, samples, days, null, DealRating.LEARNING
        );
    }
}
