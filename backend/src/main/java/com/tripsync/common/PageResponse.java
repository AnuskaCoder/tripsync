package com.tripsync.common;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PageResponse<T> {
    private List<T> content;
    private int pageNumber;
    private int pageSize;
    private long totalElements;
    private int totalPages;
    private boolean last;
    private boolean first;
    private boolean empty;

    public static <T> Builder<T> builder() {
        return new Builder<>();
    }

    public static class Builder<T> {
        private final PageResponse<T> value = new PageResponse<>();
        public Builder<T> content(List<T> value) { this.value.content = value; return this; }
        public Builder<T> pageNumber(int value) { this.value.pageNumber = value; return this; }
        public Builder<T> pageSize(int value) { this.value.pageSize = value; return this; }
        public Builder<T> totalElements(long value) { this.value.totalElements = value; return this; }
        public Builder<T> totalPages(int value) { this.value.totalPages = value; return this; }
        public Builder<T> last(boolean value) { this.value.last = value; return this; }
        public Builder<T> first(boolean value) { this.value.first = value; return this; }
        public Builder<T> empty(boolean value) { this.value.empty = value; return this; }
        public PageResponse<T> build() { return value; }
    }

    public static <T> PageResponse<T> of(org.springframework.data.domain.Page<T> page) {
        return PageResponse.<T>builder()
                .content(page.getContent())
                .pageNumber(page.getNumber())
                .pageSize(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .last(page.isLast())
                .first(page.isFirst())
                .empty(page.isEmpty())
                .build();
    }
}
