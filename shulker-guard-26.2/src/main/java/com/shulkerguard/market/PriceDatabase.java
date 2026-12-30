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
        STEAL_DEAL,
        GOOD_DEAL,
        FAIR,
        OVERPRICED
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

    public static final class ItemPriceRecord {
        public String displayName = "";
        public int totalSamples = 0;
        public long lastSeenMs = 0L;
        public List<Double> recentPrices = new ArrayList<>();
        public Map<String, DailyStat> dailyHistory = new LinkedHashMap<>();

        public void addObservation(double unitPrice, String label, String dayKey) {
            if (label != null && !label.isBlank()) {
                this.displayName = label;
            }
            this.totalSamples++;
            this.lastSeenMs = System.currentTimeMillis();

            this.recentPrices.add(unitPrice);
            while (this.recentPrices.size() > MAX_RECENT_SAMPLES) {
                this.recentPrices.remove(0);
            }

            DailyStat today = this.dailyHistory.get(dayKey);
            if (today == null) {
                this.dailyHistory.put(dayKey, new DailyStat(unitPrice));
                trimOldDays();
            } else {
                today.record(unitPrice);
            }
        }

        private void trimOldDays() {
            while (this.dailyHistory.size() > MAX_DAYS_HISTORY) {
                String oldestKey = this.dailyHistory.keySet().iterator().next();
                this.dailyHistory.remove(oldestKey);
            }
        }

        public double computeMedian() {
            if (recentPrices.isEmpty()) {
                return 0;
            }
            List<Double> sorted = new ArrayList<>(recentPrices);
            Collections.sort(sorted);
            int mid = sorted.size() / 2;
            if (sorted.size() % 2 == 0) {
                return (sorted.get(mid - 1) + sorted.get(mid)) / 2.0;
            }
            return sorted.get(mid);
        }

        public Double computeDailyTrendPercent() {
            if (dailyHistory.size() < 2) {
                return null;
            }
            List<DailyStat> stats = new ArrayList<>(dailyHistory.values());
            DailyStat latest = stats.get(stats.size() - 1);
            DailyStat previous = stats.get(stats.size() - 2);
            double prevAvg = previous.average();
            if (prevAvg <= 0) {
                return null;
            }
            return ((latest.average() - prevAvg) / prevAvg) * 100.0;
        }
    }

    public record PriceEvaluation(
            double listedPrice,
            double medianPrice,
            double diffPercent,
            int totalSamples,
            int daysTracked,
            Double dailyTrendPercent,
            DealRating rating
    ) {
    }

    private static final class DatabaseRoot {
        public Map<String, Map<String, ItemPriceRecord>> servers = new HashMap<>();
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
        if (!dirty) {
            return;
        }
        long now = System.currentTimeMillis();
        if (!force && (now - lastSaveMs) < SAVE_DEBOUNCE_MS) {
            return;
        }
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

    public static String buildItemKey(ItemStack stack) {
        String baseId = BuiltInRegistries.ITEM.getKey(stack.getItem()).toString();
        if (ShulkerInspection.isShulkerBox(stack)) {
            ShulkerInspection.InspectionResult inspection = ShulkerInspection.inspect(stack);
            if (!inspection.hasContainerComponent() || inspection.filledSlots() == 0) {
                return "shulker:empty";
            }
            if (inspection.isSuspicious()) {
                return "shulker:suspicious:" + inspection.filledSlots();
            }
            // Group legitimate shulkers by primary item signature so prices stay accurate
            String label = AuctionLoreParser.stripFormatting(stack.getHoverName().getString())
                    .toLowerCase(Locale.ROOT)
                    .replaceAll("[^a-z0-9\\u0600-\\u06FF]+", "_")
                    .replaceAll("^_+|_+$", "");
            if (label.isEmpty()) {
                label = "filled_" + inspection.filledSlots();
            }
            return "shulker:" + label;
        }

        int countSuffix = stack.getCount() > 1 ? ":unit" : ":single";
        return baseId + countSuffix;
    }

    public static void recordObservation(ItemStack stack, double totalPrice) {
        if (stack.isEmpty() || totalPrice <= 0) {
            return;
        }
        // Never pollute legitimate shulker price history with scam listings
        if (ShulkerInspection.isShulkerBox(stack)) {
            ShulkerInspection.InspectionResult inspection = ShulkerInspection.inspect(stack);
            if (inspection.isSuspicious()) {
                return;
            }
        }

        String serverKey = currentServerKey();
        String itemKey = buildItemKey(stack);
        String dayKey = LocalDate.now().toString();
        double normalizedPrice = ShulkerInspection.isShulkerBox(stack)
                ? totalPrice
                : (totalPrice / Math.max(1, stack.getCount()));

        Map<String, ItemPriceRecord> serverMap = root.servers.computeIfAbsent(serverKey, k -> new HashMap<>());
        ItemPriceRecord record = serverMap.computeIfAbsent(itemKey, k -> new ItemPriceRecord());
        String displayName = AuctionLoreParser.stripFormatting(stack.getHoverName().getString());
        record.addObservation(normalizedPrice, displayName, dayKey);
        dirty = true;
    }

    public static PriceEvaluation evaluate(ItemStack stack, double listedTotalPrice) {
        if (stack.isEmpty() || listedTotalPrice <= 0) {
            return null;
        }

        Map<String, ItemPriceRecord> serverMap = root.servers.get(currentServerKey());
        if (serverMap == null) {
            return new PriceEvaluation(listedTotalPrice, 0, 0, 0, 0, null, DealRating.LEARNING);
        }

        ItemPriceRecord record = serverMap.get(buildItemKey(stack));
        int minSamples = Math.max(2, ShulkerGuardConfig.get().minSamplesBeforeRating);
        if (record == null || record.totalSamples < minSamples) {
            int seen = record == null ? 0 : record.totalSamples;
            int days = record == null ? 0 : record.dailyHistory.size();
            return new PriceEvaluation(listedTotalPrice, 0, 0, seen, days, null, DealRating.LEARNING);
        }

        double normalizedPrice = ShulkerInspection.isShulkerBox(stack)
                ? listedTotalPrice
                : (listedTotalPrice / Math.max(1, stack.getCount()));
        double median = record.computeMedian();
        if (median <= 0) {
            return new PriceEvaluation(listedTotalPrice, 0, 0, record.totalSamples, record.dailyHistory.size(), null, DealRating.LEARNING);
        }

        double ratio = normalizedPrice / median;
        double diffPercent = (ratio - 1.0) * 100.0;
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

        double comparableMedian = ShulkerInspection.isShulkerBox(stack)
                ? median
                : (median * Math.max(1, stack.getCount()));

        return new PriceEvaluation(
                listedTotalPrice,
                comparableMedian,
                diffPercent,
                record.totalSamples,
                record.dailyHistory.size(),
                record.computeDailyTrendPercent(),
                rating
        );
    }

    public static int getLearnedItemCountForCurrentServer() {
        Map<String, ItemPriceRecord> serverMap = root.servers.get(currentServerKey());
        return serverMap == null ? 0 : serverMap.size();
    }
}
