package com.shulkerguard.data;

import com.shulkerguard.tooltip.ShulkerTooltipData;
import it.unimi.dsi.fastutil.objects.Object2IntMap;
import net.minecraft.core.Holder;
import net.minecraft.core.NonNullList;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.DyeColor;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.component.ItemContainerContents;
import net.minecraft.world.item.component.ItemLore;
import net.minecraft.world.item.enchantment.Enchantment;
import net.minecraft.world.item.enchantment.ItemEnchantments;
import net.minecraft.world.level.block.ShulkerBoxBlock;

import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

public final class ShulkerInspection {
    public static final int SLOT_COUNT = 27;
    private static final int DEFAULT_SHULKER_COLOR = 0x976797;
    private static final float LOW_DURABILITY_RATIO = 0.20F;

    private static final List<String> HIGH_VALUE_KEYWORDS = List.of(
            "الترا", "ألترا", "إلترا", "ultra",
            "اسطوري", "أسطوري", "legendary", "mythic", "ميثك",
            "كيت", "kit", "فل", "full", "بكج", "bundle",
            "نذرايت", "netherite", "دايموند", "diamond",
            "ايليترا", "إيليترا", "elytra", "توتم", "totem",
            "بيكون", "beacon", "مطرقة", "mace", "سيف", "sword",
            "vip", "mvp", "op", "god", "rare", "نادر", "خارق"
    );

    private static final Set<Item> JUNK_ITEMS = Set.of(
            Items.PAPER,
            Items.DIRT,
            Items.COARSE_DIRT,
            Items.COBBLESTONE,
            Items.STONE,
            Items.STICK,
            Items.OAK_PLANKS,
            Items.SPRUCE_PLANKS,
            Items.ROTTEN_FLESH,
            Items.STRING,
            Items.FEATHER,
            Items.WHEAT_SEEDS,
            Items.SAND,
            Items.GRAVEL,
            Items.GLASS_PANE,
            Items.OAK_BUTTON,
            Items.BONE,
            Items.ARROW
    );

    public enum ScamStatus {
        NONE,
        EMPTY,
        JUNK_ONLY,
        LOW_VALUE_MISMATCH,
        BROKEN_GEAR
    }

    public record InspectionResult(
            NonNullList<ItemStack> items,
            int filledSlots,
            int totalItemCount,
            int accentColorRgb,
            boolean hasContainerComponent,
            boolean claimsHighValue,
            ScamStatus scamStatus,
            String summaryText,
            ItemStack topItem,
            int lowDurabilityCount,
            String enchantSummary
    ) {
        public boolean isSuspicious() {
            return scamStatus != ScamStatus.NONE;
        }

        public ShulkerTooltipData toTooltipData() {
            return new ShulkerTooltipData(items, accentColorRgb, isSuspicious(), filledSlots, hasContainerComponent);
        }
    }

    private ShulkerInspection() {
    }

    public static boolean isShulkerBox(ItemStack stack) {
        if (stack.isEmpty()) {
            return false;
        }
        if (stack.getItem() instanceof BlockItem blockItem) {
            return blockItem.getBlock() instanceof ShulkerBoxBlock;
        }
        return false;
    }

    public static int getShulkerColorRgb(ItemStack stack) {
        if (stack.getItem() instanceof BlockItem blockItem && blockItem.getBlock() instanceof ShulkerBoxBlock shulkerBlock) {
            DyeColor color = shulkerBlock.getColor();
            if (color != null) {
                return color.getTextureDiffuseColor() & 0x00FFFFFF;
            }
        }
        return DEFAULT_SHULKER_COLOR;
    }

    public static InspectionResult inspect(ItemStack shulkerStack) {
        NonNullList<ItemStack> items = NonNullList.withSize(SLOT_COUNT, ItemStack.EMPTY);
        boolean hasContainer = shulkerStack.has(DataComponents.CONTAINER);

        if (hasContainer) {
            ItemContainerContents contents = shulkerStack.getOrDefault(DataComponents.CONTAINER, ItemContainerContents.EMPTY);
            contents.copyInto(items);
        }

        int filledSlots = 0;
        int totalCount = 0;
        int lowDurabilityCount = 0;
        boolean allJunk = true;

        Map<String, Integer> itemTotals = new LinkedHashMap<>();
        Map<Item, Integer> itemObjTotals = new LinkedHashMap<>();
        Map<Item, ItemStack> itemRepresentatives = new LinkedHashMap<>();
        Set<String> enchantHighlights = new LinkedHashSet<>();

        for (ItemStack slotStack : items) {
            if (slotStack.isEmpty()) {
                continue;
            }
            filledSlots++;
            totalCount += slotStack.getCount();

            if (!JUNK_ITEMS.contains(slotStack.getItem())) {
                allJunk = false;
            }

            if (isLowDurability(slotStack)) {
                lowDurabilityCount++;
            }

            collectEnchantments(slotStack, enchantHighlights);

            String name = slotStack.getHoverName().getString();
            itemTotals.merge(name, slotStack.getCount(), Integer::sum);
            itemObjTotals.merge(slotStack.getItem(), slotStack.getCount(), Integer::sum);
            itemRepresentatives.putIfAbsent(slotStack.getItem(), slotStack);
        }

        ItemStack topItem = ItemStack.EMPTY;
        int topCount = 0;
        for (Map.Entry<Item, Integer> entry : itemObjTotals.entrySet()) {
            if (entry.getValue() > topCount) {
                topCount = entry.getValue();
                topItem = itemRepresentatives.getOrDefault(entry.getKey(), ItemStack.EMPTY);
            }
        }

        boolean claimsHighValue = hasHighValueLabel(shulkerStack);
        ScamStatus status = ScamStatus.NONE;

        if (hasContainer) {
            if (filledSlots == 0) {
                status = claimsHighValue ? ScamStatus.EMPTY : ScamStatus.NONE;
            } else if (allJunk && (claimsHighValue || filledSlots <= 3)) {
                status = ScamStatus.JUNK_ONLY;
            } else if (claimsHighValue && filledSlots == 1 && totalCount <= 2) {
                status = ScamStatus.LOW_VALUE_MISMATCH;
            } else if (lowDurabilityCount > 0 && claimsHighValue) {
                status = ScamStatus.BROKEN_GEAR;
            }
        }

        String summary = buildSummary(itemTotals);
        String enchantSummary = buildEnchantSummary(enchantHighlights);

        return new InspectionResult(
                items,
                filledSlots,
                totalCount,
                getShulkerColorRgb(shulkerStack),
                hasContainer,
                claimsHighValue,
                status,
                summary,
                topItem,
                lowDurabilityCount,
                enchantSummary
        );
    }

    public static boolean isLowDurability(ItemStack stack) {
        if (stack.isEmpty() || !stack.isDamageableItem()) {
            return false;
        }
        int max = stack.getMaxDamage();
        if (max <= 0) {
            return false;
        }
        int remaining = max - stack.getDamageValue();
        return ((float) remaining / (float) max) <= LOW_DURABILITY_RATIO;
    }

    private static void collectEnchantments(ItemStack stack, Set<String> out) {
        if (out.size() >= 6) {
            return;
        }
        appendEnchantmentComponent(stack.get(DataComponents.ENCHANTMENTS), out);
        appendEnchantmentComponent(stack.get(DataComponents.STORED_ENCHANTMENTS), out);
    }

    private static void appendEnchantmentComponent(ItemEnchantments enchants, Set<String> out) {
        if (enchants == null || enchants.isEmpty()) {
            return;
        }
        for (Object2IntMap.Entry<Holder<Enchantment>> entry : enchants.entrySet()) {
            if (out.size() >= 6) {
                break;
            }
            String fullName = Enchantment.getFullname(entry.getKey(), entry.getIntValue()).getString();
            if (!fullName.isBlank()) {
                out.add(fullName);
            }
        }
    }

    public static int countItemAcrossInventory(Inventory inventory, Item target) {
        if (inventory == null || target == null) {
            return 0;
        }
        int total = 0;
        int size = inventory.getContainerSize();
        for (int i = 0; i < size; i++) {
            ItemStack slotStack = inventory.getItem(i);
            if (slotStack.isEmpty()) {
                continue;
            }
            if (slotStack.getItem() == target) {
                total += slotStack.getCount();
            } else if (isShulkerBox(slotStack) && slotStack.has(DataComponents.CONTAINER)) {
                NonNullList<ItemStack> inner = NonNullList.withSize(SLOT_COUNT, ItemStack.EMPTY);
                ItemContainerContents contents = slotStack.getOrDefault(DataComponents.CONTAINER, ItemContainerContents.EMPTY);
                contents.copyInto(inner);
                for (ItemStack innerStack : inner) {
                    if (!innerStack.isEmpty() && innerStack.getItem() == target) {
                        total += innerStack.getCount();
                    }
                }
            }
        }
        return total;
    }

    public static boolean matchesSearchQuery(ItemStack stack, String queryLower) {
        if (queryLower == null || queryLower.isEmpty()) {
            return true;
        }
        if (stack.isEmpty()) {
            return false;
        }
        if (matchesSingleItem(stack, queryLower)) {
            return true;
        }
        if (isShulkerBox(stack) && stack.has(DataComponents.CONTAINER)) {
            NonNullList<ItemStack> inner = NonNullList.withSize(SLOT_COUNT, ItemStack.EMPTY);
            ItemContainerContents contents = stack.getOrDefault(DataComponents.CONTAINER, ItemContainerContents.EMPTY);
            contents.copyInto(inner);
            for (ItemStack innerStack : inner) {
                if (!innerStack.isEmpty() && matchesSingleItem(innerStack, queryLower)) {
                    return true;
                }
            }
        }
        return false;
    }

    private static boolean matchesSingleItem(ItemStack stack, String queryLower) {
        if (stack.getHoverName().getString().toLowerCase(Locale.ROOT).contains(queryLower)) {
            return true;
        }
        String itemId = BuiltInRegistries.ITEM.getKey(stack.getItem()).getPath().replace('_', ' ').toLowerCase(Locale.ROOT);
        if (itemId.contains(queryLower)) {
            return true;
        }
        ItemEnchantments enchants = stack.get(DataComponents.ENCHANTMENTS);
        if (enchants != null && !enchants.isEmpty()) {
            for (Object2IntMap.Entry<Holder<Enchantment>> entry : enchants.entrySet()) {
                if (Enchantment.getFullname(entry.getKey(), entry.getIntValue()).getString().toLowerCase(Locale.ROOT).contains(queryLower)) {
                    return true;
                }
            }
        }
        ItemEnchantments stored = stack.get(DataComponents.STORED_ENCHANTMENTS);
        if (stored != null && !stored.isEmpty()) {
            for (Object2IntMap.Entry<Holder<Enchantment>> entry : stored.entrySet()) {
                if (Enchantment.getFullname(entry.getKey(), entry.getIntValue()).getString().toLowerCase(Locale.ROOT).contains(queryLower)) {
                    return true;
                }
            }
        }
        return false;
    }

    private static boolean hasHighValueLabel(ItemStack stack) {
        StringBuilder combined = new StringBuilder();
        combined.append(stack.getHoverName().getString()).append(' ');

        ItemLore lore = stack.get(DataComponents.LORE);
        if (lore != null) {
            for (Component line : lore.lines()) {
                combined.append(line.getString()).append(' ');
            }
        }

        String normalized = combined.toString().toLowerCase(Locale.ROOT);
        for (String keyword : HIGH_VALUE_KEYWORDS) {
            if (normalized.contains(keyword)) {
                return true;
            }
        }
        return false;
    }

    private static String buildSummary(Map<String, Integer> totals) {
        if (totals.isEmpty()) {
            return "";
        }
        StringBuilder sb = new StringBuilder();
        int shown = 0;
        for (Map.Entry<String, Integer> entry : totals.entrySet()) {
            if (shown > 0) {
                sb.append("، ");
            }
            sb.append(entry.getValue()).append("× ").append(entry.getKey());
            shown++;
            if (shown >= 3) {
                break;
            }
        }
        if (totals.size() > 3) {
            sb.append(" +").append(totals.size() - 3);
        }
        return sb.toString();
    }

    private static String buildEnchantSummary(Set<String> enchants) {
        if (enchants.isEmpty()) {
            return "";
        }
        StringBuilder sb = new StringBuilder();
        int shown = 0;
        for (String name : enchants) {
            if (shown > 0) {
                sb.append(" · ");
            }
            sb.append(name);
            shown++;
            if (shown >= 4) {
                break;
            }
        }
        if (enchants.size() > 4) {
            sb.append(" +").append(enchants.size() - 4);
        }
        return sb.toString();
    }
}
