package devPilot.backend.services.indexing;

import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor 
@Slf4j 
public class IndexingService {
    
    private static final int VECTOR_BATCH_SIZE=32;
    private static final int PROGRESS_EVERY_N_FILES=5;

        

}
