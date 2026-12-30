package com.shulkerguard.data;

import com.shulkerguard.tooltip.ShulkerTooltipData;
import net.minecraft.core.NonNullList;
import net.minecraft.core.component.DataComponents;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.DyeColor;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.item.component.ItemContainerContents;
import net.minecraft.world.item.component.ItemLore;
import net.minecraft.world.level.block.ShulkerBoxBlock;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

public final class ShulkerInspection {
    public static final int SLOT_COUNT = 27;
    private static final int DEFAULT_SHULKER_COLOR = 0x976797;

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
        LOW_VALUE_MISMATCH
    }

    public record InspectionResult(
            NonNullList<ItemStack> items,
            int filledSlots,
            int totalItemCount,
            int accentColorRgb,
            boolean hasContainerComponent,
            boolean claimsHighValue,
            ScamStatus scamStatus,
            String summaryText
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
        boolean allJunk = true;
        Map<String, Integer> itemTotals = new LinkedHashMap<>();

        for (ItemStack slotStack : items) {
            if (slotStack.isEmpty()) {
                continue;
            }
            filledSlots++;
            totalCount += slotStack.getCount();

            if (!JUNK_ITEMS.contains(slotStack.getItem())) {
                allJunk = false;
            }

            String name = slotStack.getHoverName().getString();
            itemTotals.merge(name, slotStack.getCount(), Integer::sum);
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
            }
        }

        String summary = buildSummary(itemTotals);
        return new InspectionResult(
                items,
                filledSlots,
                totalCount,
                getShulkerColorRgb(shulkerStack),
                hasContainer,
                claimsHighValue,
                status,
                summary
        );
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
}
